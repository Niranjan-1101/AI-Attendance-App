import os
import datetime
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from app.core.config import settings

class PDFReportGenerator:
    @staticmethod
    def generate_attendance_pdf(session_data: dict, records: list) -> str:
        filename = f"attendance_report_session_{session_data.get('id', 'export')}.pdf"
        file_path = os.path.join(settings.REPORTS_DIR, filename)

        doc = SimpleDocTemplate(
            file_path,
            pagesize=letter,
            rightMargin=36,
            leftMargin=36,
            topMargin=36,
            bottomMargin=36
        )

        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'DocTitle',
            parent=styles['Heading1'],
            fontSize=22,
            textColor=colors.HexColor('#0F172A'),
            spaceAfter=12
        )
        subtitle_style = ParagraphStyle(
            'DocSubTitle',
            parent=styles['Normal'],
            fontSize=11,
            textColor=colors.HexColor('#475569'),
            spaceAfter=20
        )

        elements = []

        # Title Block
        elements.append(Paragraph("AI Face Recognition Attendance Report", title_style))
        elements.append(Paragraph(
            f"Class: <b>{session_data.get('course_class', 'N/A')}</b> | "
            f"Date: <b>{session_data.get('date_str', str(datetime.date.today()))}</b> | "
            f"Status: <b>{session_data.get('status', 'Finalized')}</b>",
            subtitle_style
        ))

        # Summary Metrics Table
        summary_data = [
            ["Total Enrolled", "Present Today", "Absent Today", "Unknown Faces"],
            [
                str(session_data.get("total_students", 0)),
                str(session_data.get("present_count", 0)),
                str(session_data.get("absent_count", 0)),
                str(session_data.get("unknown_count", 0))
            ]
        ]
        sum_table = Table(summary_data, colWidths=[130, 130, 130, 130])
        sum_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1E293B')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
            ('BACKGROUND', (0, 1), (-1, 1), colors.HexColor('#F8FAFC')),
            ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#CBD5E1')),
        ]))
        elements.append(sum_table)
        elements.append(Spacer(1, 20))

        # Roster Detail Table
        table_data = [["Student ID", "Name", "Class", "Status", "First Seen", "Confidence"]]
        for r in records:
            status_text = r.get("status", "Absent")
            table_data.append([
                r.get("student_code", ""),
                r.get("student_name", ""),
                r.get("course_class", ""),
                status_text,
                r.get("first_seen_ts") or "-",
                f"{int(r.get('confidence', 0) * 100)}%" if r.get("confidence") else "-"
            ])

        roster_table = Table(table_data, colWidths=[80, 150, 90, 80, 70, 70])
        roster_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0284C7')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 9),
            ('ALIGN', (0, 0), (2, -1), 'LEFT'),
            ('ALIGN', (3, 0), (-1, -1), 'CENTER'),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#E2E8F0')),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F8FAFC')]),
        ]))
        elements.append(roster_table)

        doc.build(elements)
        return file_path
