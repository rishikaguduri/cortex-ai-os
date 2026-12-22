import io
import re
import zipfile
from pathlib import Path
from xml.etree import ElementTree

from pypdf import PdfReader

from .settings import MAX_CHUNKS, MAX_EXTRACTED_CHARS


def extract_text(filename, data):
    ext = Path(filename).suffix.lower()
    if ext in {".txt", ".md", ".csv"}:
        text = data.decode("utf-8-sig")
    elif ext == ".pdf":
        reader = PdfReader(io.BytesIO(data))
        if reader.is_encrypted:
            raise ValueError("Encrypted PDFs are not supported")
        if len(reader.pages) > 150:
            raise ValueError("PDFs must contain at most 150 pages")
        pages = []
        size = 0
        for page in reader.pages:
            part = page.extract_text() or ""
            size += len(part)
            if size > MAX_EXTRACTED_CHARS:
                raise ValueError("Document contains too much text")
            pages.append(part)
        text = "\n\n".join(pages)
    elif ext == ".docx":
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            info = archive.getinfo("word/document.xml")
            if info.file_size > 5_000_000:
                raise ValueError("Document XML is too large")
            root = ElementTree.fromstring(archive.read(info))
        ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
        text = "\n".join(
            "".join(node.text or "" for node in paragraph.iter(ns + "t"))
            for paragraph in root.iter(ns + "p")
        )
    else:
        raise ValueError("Use a PDF, DOCX, TXT, MD or CSV file")
    text = text.replace("\x00", "").strip()
    if not text:
        raise ValueError("No readable text found. Scanned PDFs require OCR before upload.")
    if len(text) > MAX_EXTRACTED_CHARS:
        raise ValueError("Document contains too much text (200,000 characters maximum)")
    return text


def chunk_text(text, size=160, overlap=30):
    words = re.findall(r"\S+", text)
    chunks = []
    start = 0
    while start < len(words):
        end = min(len(words), start + size)
        chunks.append(" ".join(words[start:end]))
        if end == len(words):
            break
        start = end - overlap
    if len(chunks) > MAX_CHUNKS:
        raise ValueError("Document is too long; split it into smaller files")
    return chunks
