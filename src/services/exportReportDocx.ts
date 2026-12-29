import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType
} from 'docx';
import type { Assignment, Submission } from '../types/science';
import { REPORT_SECTION_LABELS, SUBJECT_META } from '../data/experimentsIndex';

function safeFileSlug(input: string): string {
  return (
    input
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 36) || 'BaoCao'
  );
}

async function loadSnapshotBytes(
  snapshotRef: string
): Promise<{ bytes: Uint8Array; type: 'jpg' | 'png' } | null> {
  try {
    if (snapshotRef.startsWith('/api/uploads/') || snapshotRef.startsWith('http')) {
      const res = await fetch(snapshotRef, { credentials: 'include' });
      if (!res.ok) return null;
      const contentType = res.headers.get('content-type') ?? '';
      const type: 'jpg' | 'png' = contentType.includes('png') ? 'png' : 'jpg';
      const buf = await res.arrayBuffer();
      return { bytes: new Uint8Array(buf), type };
    }
    const comma = snapshotRef.indexOf(',');
    if (comma < 0) return null;
    const header = snapshotRef.slice(0, comma).toLowerCase();
    const type: 'jpg' | 'png' = header.includes('image/png') ? 'png' : 'jpg';
    const raw = atob(snapshotRef.slice(comma + 1));
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return { bytes, type };
  } catch {
    return null;
  }
}

const CELL_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' }
};

export async function exportReportDocx(params: {
  assignment: Assignment;
  submission: Pick<
    Submission,
    | 'studentName'
    | 'studentCode'
    | 'studentUsername'
    | 'studentSchool'
    | 'studentClass'
    | 'tableValues'
    | 'calcAnswers'
    | 'report'
    | 'snapshotDataUrl'
    | 'score'
    | 'feedback'
    | 'submittedAt'
  >;
}): Promise<string> {
  const { assignment, submission } = params;
  const subjectLabel = SUBJECT_META[assignment.subject]?.label ?? assignment.subject;
  const dateText = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(
    submission.submittedAt ? new Date(submission.submittedAt) : new Date()
  );

  const run = (text: string, opts: { bold?: boolean; italics?: boolean; size?: number } = {}) =>
    new TextRun({ text, font: 'Times New Roman', size: opts.size ?? 24, bold: opts.bold, italics: opts.italics });

  const infoRows: [string, string][] = [
    ['Họ và tên:', submission.studentName || '—'],
    ['Mã học sinh:', submission.studentCode || '—'],
    ['Trường / Lớp:', `${submission.studentSchool || '—'} · Lớp ${submission.studentClass || assignment.className || '—'}`],
    ['Phân môn / Khối:', `${subjectLabel} · Khối ${assignment.grade}`],
    ['Bài thực hành:', `${assignment.lessonCode} — ${assignment.title}`],
    ['Ngày thực hiện:', dateText]
  ];
  if (typeof submission.score === 'number') {
    infoRows.push(['Điểm đánh giá:', `${submission.score}/10`]);
  }
  if (submission.feedback) {
    infoRows.push(['Nhận xét GV:', submission.feedback]);
  }

  const infoTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: infoRows.map(
      ([k, v]) =>
        new TableRow({
          children: [
            new TableCell({
              width: { size: 30, type: WidthType.PERCENTAGE },
              borders: CELL_BORDERS,
              shading: { fill: 'F1F5F9', type: ShadingType.CLEAR },
              children: [new Paragraph({ children: [run(k, { bold: true, size: 22 })] })]
            }),
            new TableCell({
              width: { size: 70, type: WidthType.PERCENTAGE },
              borders: CELL_BORDERS,
              children: [new Paragraph({ children: [run(v, { size: 22 })] })]
            })
          ]
        })
    )
  });

  const children: (Paragraph | Table)[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [run('BÁO CÁO THỰC HÀNH THÍ NGHIỆM 3D', { bold: true, size: 30 })]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [run(assignment.title.toUpperCase(), { bold: true, size: 24 })]
    }),
    infoTable,
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 260, after: 120 },
      children: [run('I. BẢNG SỐ LIỆU THÍ NGHIỆM', { bold: true })]
    })
  ];

  const cols = assignment.table.columns;
  if (cols.length > 0 && assignment.table.rows.length > 0) {
    const colPct = Math.floor(100 / cols.length);
    const dataTable = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          tableHeader: true,
          children: cols.map(
            (c) =>
              new TableCell({
                width: { size: colPct, type: WidthType.PERCENTAGE },
                borders: CELL_BORDERS,
                shading: { fill: 'E2E8F0', type: ShadingType.CLEAR },
                children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run(c.label, { bold: true, size: 22 })] })]
              })
          )
        }),
        ...assignment.table.rows.map(
          (row) =>
            new TableRow({
              children: cols.map((c) => {
                const val = c.editable
                  ? submission.tableValues[row.id]?.[c.key] ?? row.cells[c.key] ?? ''
                  : row.cells[c.key] ?? '';
                return new TableCell({
                  width: { size: colPct, type: WidthType.PERCENTAGE },
                  borders: CELL_BORDERS,
                  children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run(val || ' ', { size: 22 })] })]
                });
              })
            })
        )
      ]
    });
    children.push(dataTable);
  }

  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 260, after: 120 },
      children: [run('II. PHẦN TÍNH TOÁN', { bold: true })]
    })
  );

  assignment.calculations.forEach((calc, idx) => {
    const ans = submission.calcAnswers[calc.id] ?? { steps: '', result: '' };
    children.push(
      new Paragraph({
        spacing: { before: 100, after: 40 },
        children: [
          run(`${idx + 1}. ${calc.label}`, { bold: true }),
          calc.formulaHint ? run(` (Gợi ý: ${calc.formulaHint})`, { italics: true, size: 22 }) : run('')
        ]
      }),
      new Paragraph({
        indent: { left: 360 },
        spacing: { after: 40 },
        children: [run('Các bước thực hiện: ', { bold: true, size: 22 }), run(ans.steps || '............................', { size: 22 })]
      }),
      new Paragraph({
        indent: { left: 360 },
        spacing: { after: 80 },
        children: [
          run('Kết quả: ', { bold: true, size: 22 }),
          run(`${ans.result || '............'} ${calc.unit}`.trim(), { size: 22 })
        ]
      })
    );
  });

  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 260, after: 120 },
      children: [run('III. BÁO CÁO NHẬN XÉT & KẾT LUẬN', { bold: true })]
    })
  );

  for (const sec of assignment.reportSections) {
    const content = (submission.report[sec] ?? '').trim();
    children.push(
      new Paragraph({
        spacing: { before: 100, after: 40 },
        children: [run(`• ${REPORT_SECTION_LABELS[sec]}:`, { bold: true })]
      }),
      new Paragraph({
        indent: { left: 360 },
        spacing: { after: 60 },
        children: [run(content || '..................................................................................', { size: 22 })]
      })
    );
  }

  if (submission.snapshotDataUrl) {
    const decoded = await loadSnapshotBytes(submission.snapshotDataUrl);
    if (decoded) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 260, after: 120 },
          children: [run('IV. ẢNH CHỤP MÔ PHỎNG THÍ NGHIỆM 3D', { bold: true })]
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new ImageRun({
              data: decoded.bytes,
              type: decoded.type,
              transformation: { width: 480, height: 270 }
            })
          ]
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 60 },
          children: [run('Ảnh chụp trực tiếp từ phòng thí nghiệm KhoaHoc3D THCS', { italics: true, size: 20 })]
        })
      );
    }
  }

  const doc = new Document({
    sections: [{ children }]
  });
  const blob = await Packer.toBlob(doc);
  const filename = `BaoCao_${safeFileSlug(assignment.lessonCode)}_${safeFileSlug(submission.studentCode || submission.studentName)}.docx`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return filename;
}
