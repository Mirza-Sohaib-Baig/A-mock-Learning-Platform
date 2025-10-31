import {
    Controller,
    Post,
    Get,
    Delete,
    Body,
    Param,
    UseGuards,
    Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { Role } from '../../../common/enums/role.enum';
import { ReportsService } from '../services/reports.service';
import { GenerateReportDto } from '../dto/report-filters.dto';
import {
    ReportResponseDto,
    ReportListDto,
    ReportDataDto,
} from '../dto/report-response.dto';

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
    constructor(private readonly reportsService: ReportsService) { }

    @Post('generate')
    @Roles(Role.Admin, Role.SuperAdmin)
    async generateReport(
        @Body() dto: GenerateReportDto,
        @Request() req,
    ): Promise<ReportResponseDto> {
        return this.reportsService.generateReport(dto, req.user.userId, req.user);
    }

    @Get()
    @Roles(Role.Admin, Role.SuperAdmin)
    async listReports(@Request() req): Promise<ReportListDto> {
        return this.reportsService.listReports(req.user.userId, req.user);
    }

    @Get(':reportId')
    @Roles(Role.Admin, Role.SuperAdmin)
    async getReport(
        @Param('reportId') reportId: string,
        @Request() req,
    ): Promise<ReportResponseDto> {
        return this.reportsService.getReportById(
            reportId,
            req.user.userId,
            req.user,
        );
    }

    @Get(':reportId/data')
    @Roles(Role.Admin, Role.SuperAdmin)
    async getReportData(
        @Param('reportId') reportId: string,
        @Request() req,
    ): Promise<ReportDataDto> {
        const result = await this.reportsService.getReportById(
            reportId,
            req.user.userId,
            req.user,
        );
        return result.data;
    }

    @Delete(':reportId')
    @Roles(Role.Admin, Role.SuperAdmin)
    async deleteReport(
        @Param('reportId') reportId: string,
        @Request() req,
    ): Promise<{ message: string }> {
        await this.reportsService.deleteReport(reportId, req.user.userId, req.user);
        return { message: 'Report deleted successfully' };
    }
}

