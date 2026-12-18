#!/usr/bin/env python3
"""Генератор карточки реквизитов ОсОО «ТПК Курсинвест» в формате DOCX без внешних зависимостей."""

from pathlib import Path
from xml.sax.saxutils import escape
import zipfile


OUT_PATH = Path(__file__).resolve().parent / "Карточка_реквизитов_ТПК_Курсинвест.docx"

ROWS = [
    ("Полное наименование", "Общество с ограниченной ответственностью «ТПК Курсинвест»", False),
    ("Сокращённое наименование", "ОсОО «ТПК Курсинвест»", False),
    ("Юрисдикция", "Кыргызская Республика", False),
    ("ИНН (РФ / КИО)", "9909786099", False),
    ("ИНН (Кыргызская Республика)", "[Заполнить]", True),
    ("Код ГНИ / Налоговый орган", "[Заполнить]", True),
    ("Регистрационный номер СФ", "[Заполнить]", True),
    ("ОКПО", "[Заполнить]", True),
    ("Юридический адрес (КР)", "[Заполнить]", True),
    ("Телефон / Контактный email", "[Заполнить]", True),
    ("Банк получателя (RUB, РФ)", "ПАО «БАНК УРАЛСИБ»", False),
    ("БИК (РФ)", "045004725", False),
    ("Корреспондентский счёт (РФ)", "30101810400000000725", False),
    ("Расчётный счёт (RUB, РФ)", "40807810532170000004", False),
    ("Банк получателя (КР)", "[Заполнить]", True),
    ("БИК (КР)", "[Заполнить]", True),
    ("Расчётный счёт в КР (KGS / USD)", "[Заполнить]", True),
    ("Руководитель (Ф.И.О., должность, основание полномочий)", "[Заполнить]", True),
]


def make_paragraph(text: str, *, bold: bool = False, size_half_pt: int = 20, color: str = "0F172A", align: str = "left", space_before: int = 40, space_after: int = 40) -> str:
    r_pr = (
        f'<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>'
        f'{"<w:b/>" if bold else ""}'
        f'<w:color w:val="{color}"/>'
        f'<w:sz w:val="{size_half_pt}"/><w:szCs w:val="{size_half_pt}"/></w:rPr>'
    )
    p_pr = (
        f'<w:pPr><w:jc w:val="{align}"/>'
        f'<w:spacing w:before="{space_before}" w:after="{space_after}"/></w:pPr>'
    )
    return f'<w:p>{p_pr}<w:r>{r_pr}<w:t xml:space="preserve">{escape(text)}</w:t></w:r></w:p>'


def make_table() -> str:
    rows_xml = []
    # Header row
    rows_xml.append(
        '<w:tr>'
        '<w:trPr><w:tblHeader/></w:trPr>'
        '<w:tc><w:tcPr><w:tcW w:w="3600" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="1E3A5F"/>'
        '<w:tcMar><w:top w:w="110" w:type="dxa"/><w:bottom w:w="110" w:type="dxa"/><w:left w:w="150" w:type="dxa"/><w:right w:w="150" w:type="dxa"/></w:tcMar></w:tcPr>'
        + make_paragraph("Параметр", bold=True, size_half_pt=20, color="FFFFFF", space_before=0, space_after=0)
        + '</w:tc>'
        '<w:tc><w:tcPr><w:tcW w:w="5760" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="1E3A5F"/>'
        '<w:tcMar><w:top w:w="110" w:type="dxa"/><w:bottom w:w="110" w:type="dxa"/><w:left w:w="150" w:type="dxa"/><w:right w:w="150" w:type="dxa"/></w:tcMar></w:tcPr>'
        + make_paragraph("Значение", bold=True, size_half_pt=20, color="FFFFFF", space_before=0, space_after=0)
        + '</w:tc>'
        '</w:tr>'
    )

    for idx, (label, value, is_placeholder) in enumerate(ROWS):
        bg = "FFFBEB" if is_placeholder else ("F8FAFC" if idx % 2 == 1 else "FFFFFF")
        val_color = "B45309" if is_placeholder else "0F172A"
        rows_xml.append(
            '<w:tr>'
            f'<w:tc><w:tcPr><w:tcW w:w="3600" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="{bg}"/>'
            '<w:tcMar><w:top w:w="90" w:type="dxa"/><w:bottom w:w="90" w:type="dxa"/><w:left w:w="150" w:type="dxa"/><w:right w:w="150" w:type="dxa"/></w:tcMar></w:tcPr>'
            + make_paragraph(label, bold=True, size_half_pt=19, color="334155", space_before=0, space_after=0)
            + '</w:tc>'
            f'<w:tc><w:tcPr><w:tcW w:w="5760" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="{bg}"/>'
            '<w:tcMar><w:top w:w="90" w:type="dxa"/><w:bottom w:w="90" w:type="dxa"/><w:left w:w="150" w:type="dxa"/><w:right w:w="150" w:type="dxa"/></w:tcMar></w:tcPr>'
            + make_paragraph(value, bold=is_placeholder, size_half_pt=19, color=val_color, space_before=0, space_after=0)
            + '</w:tc>'
            '</w:tr>'
        )

    return (
        '<w:tbl>'
        '<w:tblPr>'
        '<w:tblW w:w="9360" w:type="dxa"/>'
        '<w:tblBorders>'
        '<w:top w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>'
        '<w:left w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>'
        '<w:bottom w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>'
        '<w:right w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>'
        '<w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>'
        '<w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>'
        '</w:tblBorders>'
        '</w:tblPr>'
        '<w:tblGrid><w:gridCol w:w="3600"/><w:gridCol w:w="5760"/></w:tblGrid>'
        + "".join(rows_xml)
        + '</w:tbl>'
    )


def build_document_xml() -> str:
    body = [
        make_paragraph("КЫРГЫЗСКАЯ РЕСПУБЛИКА", bold=True, size_half_pt=18, color="64748B", space_before=0, space_after=20),
        make_paragraph("КАРТОЧКА РЕКВИЗИТОВ", bold=True, size_half_pt=32, color="0F172A", space_before=0, space_after=40),
        make_paragraph("Общество с ограниченной ответственностью «ТПК Курсинвест» · Проект KURS HUB", bold=False, size_half_pt=20, color="1E3A5F", space_before=0, space_after=180),
        make_table(),
        make_paragraph("Примечание: поля со статусом [Заполнить] требуют внесения регистрационных и банковских данных Кыргызской Республики перед отправкой контрагентам.", bold=False, size_half_pt=17, color="64748B", space_before=160, space_after=0),
        '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1000" w:bottom="1000" w:left="1200" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr>',
    ]
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        '<w:body>' + "".join(body) + '</w:body></w:document>'
    )


CONTENT_TYPES_XML = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>"""

RELS_XML = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>"""

DOC_RELS_XML = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>"""

STYLES_XML = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr>
  </w:style>
</w:styles>"""


def main() -> None:
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(OUT_PATH, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", CONTENT_TYPES_XML)
        zf.writestr("_rels/.rels", RELS_XML)
        zf.writestr("word/_rels/document.xml.rels", DOC_RELS_XML)
        zf.writestr("word/styles.xml", STYLES_XML)
        zf.writestr("word/document.xml", build_document_xml())
    print(f"Written {OUT_PATH}")


if __name__ == "__main__":
    main()
