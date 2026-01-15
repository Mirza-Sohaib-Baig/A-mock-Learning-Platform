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

    // TEMPORARY: Enhanced logging for debugging
    this.logger.log('=== MUX Service Initialization ===');
    this.logger.log(`MUX_TOKEN_ID: ${tokenId ? 'SET (length: ' + tokenId.length + ', ends with: ***' + tokenId.slice(-4) + ')' : 'NOT SET'}`);
    this.logger.log(`MUX_TOKEN_SECRET: ${tokenSecret ? 'SET (length: ' + tokenSecret.length + ', ends with: ***' + tokenSecret.slice(-4) + ')' : 'NOT SET'}`);

    if (!tokenId || !tokenSecret) {
      this.logger.warn(
        'MUX configuration missing. Video uploads will not be available.',
      );
      this.logger.warn(`Missing: ${!tokenId ? 'MUX_TOKEN_ID' : ''} ${!tokenSecret ? 'MUX_TOKEN_SECRET' : ''}`);
      this.isConfigured = false;
    } else {
      try {
        this.muxClient = new Mux({
          tokenId,
          tokenSecret,
        });
        this.isConfigured = true;
        this.logger.log('MUX service initialized successfully');
      } catch (error) {
        this.logger.error('Failed to initialize MUX service:', error);
        this.logger.error('Error details:', {
          message: error?.message,
          name: error?.name,
          stack: error?.stack,
        });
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
    // TEMPORARY: Enhanced logging for debugging
    const tokenId = this.configService.get<string>('MUX_TOKEN_ID');
    const tokenSecret = this.configService.get<string>('MUX_TOKEN_SECRET');
    
    this.logger.log(`=== MUX createAssetFromUrl called ===`);
    this.logger.log(`fileName: ${fileName}`);
    this.logger.log(`fileUrl: ${fileUrl}`);
    this.logger.log(`MUX_TOKEN_ID configured: ${!!tokenId} (${tokenId ? '***' + tokenId.slice(-4) : 'NOT SET'})`);
    this.logger.log(`MUX_TOKEN_SECRET configured: ${!!tokenSecret} (${tokenSecret ? '***' + tokenSecret.slice(-4) : 'NOT SET'})`);
    this.logger.log(`isServiceConfigured: ${this.isServiceConfigured()}`);
    this.logger.log(`muxClient exists: ${!!this.muxClient}`);
    
    if (!this.isServiceConfigured()) {
      const errorMsg = 'MUX service is not configured. Please set MUX_TOKEN_ID and MUX_TOKEN_SECRET environment variables.';
      this.logger.error(errorMsg);
      throw new Error(errorMsg);
    }

    try {
      this.logger.log(`Creating MUX asset from URL for ${fileName}`);
      if (!this.muxClient) {
        const errorMsg = 'MUX service is not configured. Please set MUX_TOKEN_ID and MUX_TOKEN_SECRET environment variables.';
        this.logger.error(errorMsg);
        throw new Error(errorMsg);
      }
      
      this.logger.log(`Calling muxClient.video.assets.create with URL: ${fileUrl}`);
      const asset = await this.muxClient.video.assets.create({
        inputs: [{ url: fileUrl }],
        playback_policy: ['public'],
        mp4_support: 'standard',
      });
      this.logger.log(`MUX asset created successfully: ${asset.id}`);
      // Poll until ready/errored (reuse your existing loop)
      let attempts = 0;
      const maxAttempts = 60;
      let current = asset;
      while (attempts < maxAttempts) {
        const fetched = await this.muxClient!.video.assets.retrieve(current.id);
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
    } catch (e) {
      // TEMPORARY: Enhanced error logging for debugging
      const errorDetails: any = {
        message: e?.message || 'Unknown error',
        name: e?.name || 'Error',
        stack: e?.stack,
        code: e?.code,
        status: e?.status,
        statusCode: e?.statusCode,
        response: e?.response,
        constructorName: e?.constructor?.name,
        allProperties: Object.keys(e || {}),
      };
      
      // Try to extract more details from the error
      if (e?.response) {
        try {
          errorDetails.responseData = typeof e.response === 'string' 
            ? e.response 
            : JSON.stringify(e.response);
        } catch (stringifyError) {
          errorDetails.responseData = 'Failed to stringify response';
        }
      }
      
      // Check if it's a 401 Unauthorized error
      if (e?.status === 401 || e?.statusCode === 401 || e?.message?.includes('401') || e?.message?.includes('unauthorized')) {
        this.logger.error(`=== MUX 401 UNAUTHORIZED ERROR ===`);
        this.logger.error(`This indicates MUX API credentials are invalid or missing.`);
        this.logger.error(`MUX_TOKEN_ID: ${tokenId ? 'SET (***' + tokenId.slice(-4) + ')' : 'NOT SET'}`);
        this.logger.error(`MUX_TOKEN_SECRET: ${tokenSecret ? 'SET (***' + tokenSecret.slice(-4) + ')' : 'NOT SET'}`);
        this.logger.error(`Error details: ${JSON.stringify(errorDetails, null, 2)}`);
      }
      
      this.logger.error(`Failed to create asset from URL ${fileName}:`, e);
      this.logger.error(`Full error details: ${JSON.stringify(errorDetails, null, 2)}`);
      
      // Include more details in the error message
      const errorMessage = e?.message || 'Unknown error';
      const enhancedMessage = `Failed to upload video: ${errorMessage}${e?.status ? ` (Status: ${e.status})` : ''}${e?.code ? ` (Code: ${e.code})` : ''}`;
      
      throw new Error(enhancedMessage);
    }
  }
}
