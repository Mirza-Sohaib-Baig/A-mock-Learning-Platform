import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Mux from '@mux/mux-node';

@Injectable()
export class MuxService {
  private readonly logger = new Logger(MuxService.name);
  private readonly muxClient: Mux | null = null;
  private readonly isConfigured: boolean = false;

  constructor(private configService: ConfigService) {
    const tokenId = this.configService.get<string>('MUX_TOKEN_ID');
    const tokenSecret = this.configService.get<string>('MUX_TOKEN_SECRET');

    // Trim whitespace that might be present in Azure environment variables
    const cleanTokenId = tokenId?.trim();
    const cleanTokenSecret = tokenSecret?.trim();

    if (!cleanTokenId || !cleanTokenSecret) {
      this.logger.warn(
        'MUX configuration missing. Video uploads will not be available.',
      );
      this.logger.warn(
        `Missing: ${!cleanTokenId ? 'MUX_TOKEN_ID' : ''} ${!cleanTokenSecret ? 'MUX_TOKEN_SECRET' : ''}`,
      );
      this.isConfigured = false;
    } else {
      try {
        this.muxClient = new Mux({
          tokenId: cleanTokenId,
          tokenSecret: cleanTokenSecret,
        });
        this.isConfigured = true;
        this.logger.log('MUX service initialized successfully');
      } catch (error) {
        this.logger.error('Failed to initialize MUX service:', error);
        this.isConfigured = false;
      }
    }
  }

  /**
   * Check if MUX service is properly configured
   */
  isServiceConfigured(): boolean {
    return this.isConfigured && this.muxClient !== null;
  }

  /**
   * Upload video to MUX and return playback info
   */
  async uploadVideo(
    videoBuffer: Buffer,
    fileName: string,
  ): Promise<{
    playbackId: string;
    assetId: string;
    status: string;
    duration: number;
    aspectRatio: string;
    mp4Url?: string;
    muxUri?: string;
    fileName: string;
    uploadedAt: string;
  }> {
    if (!this.isServiceConfigured()) {
      throw new Error(
        'MUX service is not configured. Please set MUX_TOKEN_ID and MUX_TOKEN_SECRET environment variables.',
      );
    }

    try {
      this.logger.log(`Uploading video: ${fileName} to MUX`);

      // Create a direct upload
      const upload = await this.muxClient!.video.uploads.create({
        new_asset_settings: {
          playback_policy: ['public'],
          mp4_support: 'standard',
        },
        cors_origin: '*',
      });

      this.logger.log(`Created upload: ${upload.id}`);

      // Upload the video file
      const uploadResponse = await fetch(upload.url, {
        method: 'PUT',
        body: videoBuffer as any,
        headers: {
          'Content-Type': 'video/mp4',
        },
      });

      if (!uploadResponse.ok) {
        throw new Error(
          `Failed to upload video to MUX: ${uploadResponse.statusText}`,
        );
      }

      this.logger.log(
        `Video file uploaded successfully, waiting for asset creation...`,
      );

      // Wait for asset to be created and ready
      let asset;
      let attempts = 0;
      const maxAttempts = 60; // 5 minutes with 5-second intervals

      while (attempts < maxAttempts) {
        // List assets by upload_id to find the created asset
        const assetsResponse = await this.muxClient!.video.assets.list({
          upload_id: upload.id,
        });

        if (assetsResponse.data && assetsResponse.data.length > 0) {
          asset = assetsResponse.data[0];
          this.logger.log(
            `Found asset: ${asset.id}, status: ${asset.status}, attempt ${attempts + 1}/${maxAttempts}`,
          );

          if (asset.status === 'ready') {
            break;
          } else if (asset.status === 'errored') {
            const errorMessage =
              asset.data?.errors?.join(', ') ||
              asset.data?.messages?.join(', ') ||
              'Unknown error';
            this.logger.error(
              `Asset error details: ${JSON.stringify(asset.data, null, 2)}`,
            );
            throw new Error(`Video processing failed: ${errorMessage}`);
          }
        } else {
          this.logger.log(
            `No asset found yet, attempt ${attempts + 1}/${maxAttempts}`,
          );
        }

        await new Promise((resolve) => setTimeout(resolve, 5000)); // Wait 5 seconds
        attempts++;
      }

      if (!asset || asset.status !== 'ready') {
        throw new Error('Video processing timed out');
      }

      // Get playback ID
      const playbackId = asset.playback_ids?.[0]?.id;
      if (!playbackId) {
        throw new Error('No playback ID available');
      }

      this.logger.log(
        `Successfully uploaded video: ${fileName}, playback ID: ${playbackId}`,
      );

      return {
        playbackId,
        assetId: asset.id,
        status: asset.status,
        duration: asset.duration || 0,
        aspectRatio: asset.aspect_ratio || '16:9',
        mp4Url: asset.static_renditions?.files?.[0]?.url,
        muxUri: `https://stream.mux.com/${playbackId}.m3u8`, // Add this line
        fileName: fileName,
        uploadedAt: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Failed to upload video ${fileName}:`, error);
      throw new Error(`Failed to upload video: ${error.message}`);
    }
  }

  /**
   * Delete video from MUX
   */
  async deleteVideo(assetId: string): Promise<void> {
    if (!this.isServiceConfigured()) {
      this.logger.warn('MUX service is not configured. Cannot delete video.');
      return;
    }

    try {
      this.logger.log(`Deleting video asset: ${assetId} from MUX`);
      await this.muxClient!.video.assets.delete(assetId);
      this.logger.log(`Successfully deleted video asset: ${assetId}`);
    } catch (error) {
      this.logger.error(`Failed to delete video asset ${assetId}:`, error);
      throw new Error(`Failed to delete video: ${error.message}`);
    }
  }

  async createAssetFromUrl(fileUrl: string, fileName: string) {
    if (!this.isServiceConfigured()) {
      const errorMsg =
        'MUX service is not configured. Please set MUX_TOKEN_ID and MUX_TOKEN_SECRET environment variables.';
      this.logger.error(errorMsg);
      throw new Error(errorMsg);
    }

    if (!this.muxClient) {
      const errorMsg =
        'MUX service is not configured. Please set MUX_TOKEN_ID and MUX_TOKEN_SECRET environment variables.';
      this.logger.error(errorMsg);
      throw new Error(errorMsg);
    }

    try {
      this.logger.log(`Creating MUX asset from URL for ${fileName}`);
      
      // Re-initialize Mux client with fresh credentials to ensure they're current
      // This helps with Azure deployments where env vars might be loaded differently
      const tokenId = this.configService.get<string>('MUX_TOKEN_ID')?.trim();
      const tokenSecret = this.configService.get<string>('MUX_TOKEN_SECRET')?.trim();
      
      if (!tokenId || !tokenSecret) {
        throw new Error(
          'MUX credentials are missing. Please verify MUX_TOKEN_ID and MUX_TOKEN_SECRET are set in environment variables.',
        );
      }

      // Create a fresh Mux client instance to ensure credentials are current
      const muxClient = new Mux({
        tokenId,
        tokenSecret,
      });

      const asset = await muxClient.video.assets.create({
        inputs: [{ url: fileUrl }],
        playback_policy: ['public'],
        mp4_support: 'standard',
      });
      
      this.logger.log(`MUX asset created successfully: ${asset.id}`);
      // Poll until ready/errored
      let attempts = 0;
      const maxAttempts = 60;
      let current = asset;
      while (attempts < maxAttempts) {
        const fetched = await muxClient.video.assets.retrieve(current.id);
        this.logger.log(
          `Found asset: ${fetched.id}, status: ${fetched.status}, attempt ${attempts + 1}/${maxAttempts}`,
        );
        if (fetched.status === 'ready') {
          const playbackId = fetched.playback_ids?.[0]?.id;
          if (!playbackId) throw new Error('No playback ID available');
          return {
            playbackId,
            assetId: fetched.id,
            status: fetched.status,
            duration: fetched.duration || 0,
            aspectRatio: fetched.aspect_ratio || '16:9',
            mp4Url:
              (fetched.static_renditions?.files?.[0] as any)?.url || undefined,
            muxUri: `https://stream.mux.com/${playbackId}.m3u8`,
            fileName,
            uploadedAt: new Date().toISOString(),
          };
        }
        if (fetched.status === 'errored') {
          this.logger.error(
            `Asset error details: ${JSON.stringify(fetched, null, 2)}`,
          );

          // Extract error messages from the correct location
          const errorMessages =
            (fetched.errors as any)?.messages?.join(', ') ||
            (fetched.errors as any)?.type ||
            'Unknown error';

          throw new Error(`Video processing failed: ${errorMessages}`);
        }
        await new Promise((r) => setTimeout(r, 5000));
        attempts++;
        current = fetched;
      }
      throw new Error('Video processing timed out');
    } catch (e: any) {
      // Enhanced error handling for Mux API errors
      const is401Error =
        e?.status === 401 ||
        e?.statusCode === 401 ||
        e?.message?.includes('401') ||
        e?.message?.includes('unauthorized');

      if (is401Error) {
        const tokenId = this.configService.get<string>('MUX_TOKEN_ID');
        const tokenSecret = this.configService.get<string>('MUX_TOKEN_SECRET');
        
        this.logger.error('=== MUX 401 UNAUTHORIZED ERROR ===');
        this.logger.error(
          'MUX API credentials are invalid, missing, or expired.',
        );
        this.logger.error(
          `MUX_TOKEN_ID: ${tokenId ? 'SET (ends with: ***' + tokenId.trim().slice(-4) + ')' : 'NOT SET'}`,
        );
        this.logger.error(
          `MUX_TOKEN_SECRET: ${tokenSecret ? 'SET (ends with: ***' + tokenSecret.trim().slice(-4) + ')' : 'NOT SET'}`,
        );
        
        // Check for common issues
        if (tokenId && tokenId.includes(' ')) {
          this.logger.error('WARNING: MUX_TOKEN_ID contains spaces - this may cause authentication issues');
        }
        if (tokenSecret && tokenSecret.includes(' ')) {
          this.logger.error('WARNING: MUX_TOKEN_SECRET contains spaces - this may cause authentication issues');
        }
        
        // Extract Mux API error details if available
        let muxErrorDetails = '';
        if (e?.response) {
          try {
            const responseData = typeof e.response === 'string' 
              ? JSON.parse(e.response) 
              : e.response;
            if (responseData?.error) {
              muxErrorDetails = JSON.stringify(responseData.error);
            }
          } catch (parseError) {
            muxErrorDetails = String(e.response);
          }
        }
        
        this.logger.error(`Mux API Error: ${muxErrorDetails || e?.message}`);
      }

      this.logger.error(`Failed to create MUX asset from URL for ${fileName}:`, {
        message: e?.message,
        status: e?.status || e?.statusCode,
        code: e?.code,
        name: e?.name,
      });

      // Preserve original error message and status
      const errorMessage = e?.message || 'Unknown error';
      const status = e?.status || e?.statusCode;
      const enhancedMessage = `Failed to upload video: ${errorMessage}${status ? ` (Status: ${status})` : ''}`;

      throw new Error(enhancedMessage);
    }
  }
}
