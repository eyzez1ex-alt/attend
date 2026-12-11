from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from xml.sax.saxutils import escape


ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(__file__).with_name("PROJECT_REPORT_EN.md")
OUTPUT = Path(__file__).with_name("RU_Here_Project_Report_EN.docx")
PDF_OUTPUT = Path(__file__).with_name("RU_Here_Project_Report_EN.pdf")


def shade(cell, fill):
    props = cell._tc.get_or_add_tcPr()
    element = OxmlElement("w:shd")
    element.set(qn("w:fill"), fill)
    props.append(element)


def cell_margins(cell, top=60, start=75, bottom=60, end=75):
    props = cell._tc.get_or_add_tcPr()
    margins = props.first_child_found_in("w:tcMar")
    if margins is None:
        margins = OxmlElement("w:tcMar")
        props.append(margins)
    for edge, value in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = margins.find(qn(f"w:{edge}"))
        if node is None:
            node = OxmlElement(f"w:{edge}")
            margins.append(node)
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")


def set_font(run, size=8.7, bold=False, color="222222"):
    run.font.name = "Arial"
    run._element.get_or_add_rPr().rFonts.set(qn("w:ascii"), "Arial")
    run._element.get_or_add_rPr().rFonts.set(qn("w:hAnsi"), "Arial")
    run.font.size = Pt(size)
    run.bold = bold
    run.font.color.rgb = RGBColor.from_string(color)


def add_page_field(paragraph):
    run = paragraph.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instruction = OxmlElement("w:instrText")
    instruction.set(qn("xml:space"), "preserve")
    instruction.text = " PAGE "
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    displayed = OxmlElement("w:t")
    displayed.text = "1"
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    for node in (begin, instruction, separate, displayed, end):
        run._r.append(node)
    set_font(run, size=8, color="777777")


def parse_pages(text):
    pages = []
    current = None
    for line in text.splitlines():
        if line.startswith("## PAGE "):
            if current is not None:
                pages.append(current)
            current = [line[3:].strip()]
        elif current is not None:
            current.append(line)
    if current is not None:
        pages.append(current)
    return pages


def pipe_cells(line):
    return [part.strip().replace("<br>", "\n") for part in line.strip().strip("|").split("|")]


def add_table(document, rows):
    if not rows:
        return
    table = document.add_table(rows=1, cols=len(rows[0]))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    table.style = "Table Grid"
    content_width = 7.12
    widths = [2.05, content_width - 2.05] if len(rows[0]) == 2 else [content_width / len(rows[0])] * len(rows[0])
    for row_index, data in enumerate(rows):
        row = table.rows[0] if row_index == 0 else table.add_row()
        row._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
        for col_index, value in enumerate(data):
            cell = row.cells[col_index]
            cell.width = Inches(widths[col_index])
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            cell_margins(cell)
            cell.text = ""
            paragraph = cell.paragraphs[0]
            paragraph.paragraph_format.space_after = Pt(0)
            paragraph.paragraph_format.space_before = Pt(0)
            paragraph.paragraph_format.line_spacing = 1.0
            for line_index, part in enumerate(value.split("\n")):
                if line_index:
                    paragraph.add_run().add_break()
                run = paragraph.add_run(part)
                set_font(run, size=7.25 if len(rows) > 5 else 8.0, bold=(row_index == 0 or (col_index == 0 and row_index > 0)), color=("FFFFFF" if row_index == 0 else "222222"))
            if row_index == 0:
                shade(cell, "171717")
            elif row_index % 2 == 0:
                shade(cell, "F1F1F1")
    document.add_paragraph().paragraph_format.space_after = Pt(0)


def add_body_line(document, line):
    if not line.strip():
        return
    if line.startswith("### "):
        paragraph = document.add_paragraph()
        paragraph.paragraph_format.keep_with_next = True
        paragraph.paragraph_format.space_before = Pt(5)
        paragraph.paragraph_format.space_after = Pt(2)
        run = paragraph.add_run(line[4:].strip())
        set_font(run, size=10.2, bold=True, color="111111")
    elif line.startswith("- "):
        paragraph = document.add_paragraph(style="List Bullet")
        paragraph.paragraph_format.left_indent = Inches(0.22)
        paragraph.paragraph_format.first_line_indent = Inches(-0.12)
        paragraph.paragraph_format.space_after = Pt(1.6)
        paragraph.paragraph_format.line_spacing = 1.02
        set_font(paragraph.add_run(line[2:].strip()), size=8.45)
    elif len(line) > 3 and line[0].isdigit() and line[1:3] == ". ":
        paragraph = document.add_paragraph(style="List Number")
        paragraph.paragraph_format.left_indent = Inches(0.22)
        paragraph.paragraph_format.first_line_indent = Inches(-0.12)
        paragraph.paragraph_format.space_after = Pt(2)
        paragraph.paragraph_format.line_spacing = 1.02
        set_font(paragraph.add_run(line[3:].strip()), size=8.45)
    else:
        paragraph = document.add_paragraph()
        paragraph.paragraph_format.space_after = Pt(3.2)
        paragraph.paragraph_format.line_spacing = 1.04
        set_font(paragraph.add_run(line.strip()), size=8.65)


def pdf_paragraph(text, style):
    return Paragraph(escape(text).replace("\n", "<br/>"), style)


def make_pdf(pages):
    body_style = ParagraphStyle("ReportBody", fontName="Helvetica", fontSize=8.35, leading=10.4, textColor=colors.HexColor("#222222"), spaceAfter=3.2)
    bullet_style = ParagraphStyle("ReportBullet", parent=body_style, leftIndent=12, firstLineIndent=-8, spaceAfter=1.5)
    heading_style = ParagraphStyle("ReportHeading", fontName="Helvetica-Bold", fontSize=10.1, leading=12.2, textColor=colors.HexColor("#111111"), spaceBefore=5, spaceAfter=2.5, keepWithNext=True)
    section_style = ParagraphStyle("ReportSection", fontName="Helvetica-Bold", fontSize=14.2, leading=16.5, textColor=colors.HexColor("#111111"), spaceAfter=6, keepWithNext=True)
    title_style = ParagraphStyle("ReportTitle", fontName="Helvetica-Bold", fontSize=24, leading=27, textColor=colors.HexColor("#111111"), spaceAfter=0)
    subtitle_style = ParagraphStyle("ReportSubtitle", fontName="Helvetica-Bold", fontSize=8.7, leading=11, textColor=colors.HexColor("#666666"), spaceAfter=8)
    cell_style = ParagraphStyle("Cell", fontName="Helvetica", fontSize=7.0, leading=8.55, textColor=colors.HexColor("#222222"))
    cell_bold_style = ParagraphStyle("CellBold", parent=cell_style, fontName="Helvetica-Bold")
    cell_head_style = ParagraphStyle("CellHead", parent=cell_style, fontName="Helvetica-Bold", textColor=colors.white)

    story = []
    for page_index, lines in enumerate(pages):
        if page_index:
            story.append(PageBreak())
        if page_index == 0:
            story.append(Paragraph("RU here?", title_style))
            story.append(Paragraph("EMPLOYEE ATTENDANCE &amp; LEAVE MANAGEMENT", subtitle_style))
        title = lines[0].replace("PAGE ", "", 1)
        story.append(Paragraph(escape(title), section_style))

        i = 1
        while i < len(lines):
            line = lines[i]
            if line.strip().startswith("|"):
                rows = []
                while i < len(lines) and lines[i].strip().startswith("|"):
                    values = pipe_cells(lines[i])
                    if not all(set(value.replace(" ", "")) <= {"-", ":"} for value in values):
                        rows.append(values)
                    i += 1
                if rows:
                    wrapped = []
                    for row_index, row in enumerate(rows):
                        wrapped.append([
                            Paragraph(escape(value).replace("\n", "<br/>"), cell_head_style if row_index == 0 else (cell_bold_style if column_index == 0 else cell_style))
                            for column_index, value in enumerate(row)
                        ])
                    col_widths = [1.95 * inch, 5.15 * inch] if len(rows[0]) == 2 else [7.1 * inch / len(rows[0])] * len(rows[0])
                    table = Table(wrapped, colWidths=col_widths, repeatRows=1, hAlign="LEFT")
                    table.setStyle(TableStyle([
                        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#171717")),
                        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F1F1F1")]),
                        ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#D8D8D8")),
                        ("VALIGN", (0, 0), (-1, -1), "TOP"),
                        ("LEFTPADDING", (0, 0), (-1, -1), 5),
                        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                        ("TOPPADDING", (0, 0), (-1, -1), 4),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                    ]))
                    story.extend([table, Spacer(1, 4)])
                continue
            if line.startswith("### "):
                story.append(Paragraph(escape(line[4:].strip()), heading_style))
            elif line.startswith("- "):
                story.append(Paragraph("- " + escape(line[2:].strip()), bullet_style))
            elif len(line) > 3 and line[0].isdigit() and line[1:3] == ". ":
                story.append(Paragraph(escape(line[:3]) + escape(line[3:].strip()), bullet_style))
            elif line.startswith("# "):
                pass
            elif line.strip():
                story.append(pdf_paragraph(line.strip(), body_style))
            i += 1

    def draw_chrome(canvas, document):
        canvas.saveState()
        page_width, page_height = A4
        canvas.setStrokeColor(colors.HexColor("#E1E1E1"))
        canvas.setLineWidth(0.5)
        canvas.line(0.58 * inch, page_height - 0.42 * inch, page_width - 0.58 * inch, page_height - 0.42 * inch)
        canvas.setFont("Helvetica-Bold", 7)
        canvas.setFillColor(colors.HexColor("#666666"))
        canvas.drawRightString(page_width - 0.58 * inch, page_height - 0.32 * inch, "RU here?   |   EMPLOYEE ATTENDANCE MANAGEMENT")
        canvas.setFont("Helvetica", 7)
        canvas.drawCentredString(page_width / 2, 0.3 * inch, f"PROJECT REPORT   |   DECEMBER 2026   |   PAGE {document.page}")
        canvas.restoreState()

    pdf = SimpleDocTemplate(
        str(PDF_OUTPUT), pagesize=A4,
        rightMargin=0.58 * inch, leftMargin=0.58 * inch,
        topMargin=0.58 * inch, bottomMargin=0.52 * inch,
        title="RU here? — Employee Attendance and Leave Management System",
        author="RU here? Project Team",
    )
    pdf.build(story, onFirstPage=draw_chrome, onLaterPages=draw_chrome)


def main():
    markdown = SOURCE.read_text(encoding="utf-8")
    pages = parse_pages(markdown)
    if len(pages) != 5:
        raise ValueError(f"Expected exactly five report pages, found {len(pages)}")

    document = Document()
    section = document.sections[0]
    section.page_width = Inches(8.27)
    section.page_height = Inches(11.69)
    section.top_margin = Inches(0.62)
    section.bottom_margin = Inches(0.58)
    section.left_margin = Inches(0.58)
    section.right_margin = Inches(0.58)
    section.header_distance = Inches(0.28)
    section.footer_distance = Inches(0.27)

    normal = document.styles["Normal"]
    normal.font.name = "Arial"
    normal.font.size = Pt(8.65)
    normal.paragraph_format.space_after = Pt(3)
    normal.paragraph_format.line_spacing = 1.04
    for style_name in ("List Bullet", "List Number"):
        document.styles[style_name].font.name = "Arial"
        document.styles[style_name].font.size = Pt(8.45)

    header = section.header.paragraphs[0]
    header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    set_font(header.add_run("RU here?   |   EMPLOYEE ATTENDANCE MANAGEMENT"), size=7.5, bold=True, color="666666")
    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_font(footer.add_run("PROJECT REPORT   •   DECEMBER 2026   |   PAGE "), size=7.5, color="777777")
    add_page_field(footer)

    for page_index, lines in enumerate(pages):
        if page_index:
            document.add_page_break()
        title = lines[0].replace("PAGE ", "", 1)
        if page_index == 0:
            p = document.add_paragraph()
            p.paragraph_format.space_after = Pt(0)
            set_font(p.add_run("RU here?"), size=24, bold=True, color="111111")
            p = document.add_paragraph()
            p.paragraph_format.space_after = Pt(8)
            set_font(p.add_run("EMPLOYEE ATTENDANCE & LEAVE MANAGEMENT"), size=9.2, bold=True, color="666666")
        p = document.add_paragraph()
        p.paragraph_format.keep_with_next = True
        p.paragraph_format.space_before = Pt(1)
        p.paragraph_format.space_after = Pt(6)
        set_font(p.add_run(title), size=15 if page_index else 12.5, bold=True, color="111111")

        i = 1
        while i < len(lines):
            line = lines[i]
            if line.strip().startswith("|"):
                table_rows = []
                while i < len(lines) and lines[i].strip().startswith("|"):
                    cells = pipe_cells(lines[i])
                    if not all(set(cell.replace(" ", "")) <= {"-", ":"} for cell in cells):
                        table_rows.append(cells)
                    i += 1
                add_table(document, table_rows)
                continue
            if line.startswith("# "):
                i += 1
                continue
            add_body_line(document, line)
            i += 1

    document.core_properties.title = "RU here? — Employee Attendance and Leave Management System"
    document.core_properties.subject = "Five-page project introduction, Firestore schema, rules, and operating instructions"
    document.core_properties.author = "RU here? Project Team"
    document.save(OUTPUT)
    make_pdf(pages)
    print(OUTPUT)
    print(PDF_OUTPUT)


if __name__ == "__main__":
    main()
