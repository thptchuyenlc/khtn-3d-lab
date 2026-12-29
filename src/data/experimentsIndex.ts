import type { ExperimentMeta, SubjectId } from '../types/science';

export const SUBJECT_META: Record<
  SubjectId,
  {
    label: string;
    shortLabel: string;
    description: string;
    badgeCls: string;
    accentHex: string;
    ringCls: string;
    solidBgCls: string;
  }
> = {
  physics: {
    label: 'Vật lí',
    shortLabel: 'Vật lí',
    description: 'Cơ học, Quang học, Điện học và Năng lượng với các bộ đo tương tác 3D trực tiếp.',
    badgeCls: 'bg-blue-50 text-blue-800 border-blue-200',
    accentHex: '#1d4ed8',
    ringCls: 'border-blue-200 hover:border-blue-400',
    solidBgCls: 'bg-blue-700 hover:bg-blue-800 text-white'
  },
  chemistry: {
    label: 'Hóa học',
    shortLabel: 'Hóa học',
    description: 'Chuyển thể, Cấu tạo nguyên tử, Bảo toàn khối lượng, Thang pH và Phản ứng kim loại.',
    badgeCls: 'bg-orange-50 text-orange-800 border-orange-200',
    accentHex: '#c2410c',
    ringCls: 'border-orange-200 hover:border-orange-400',
    solidBgCls: 'bg-orange-700 hover:bg-orange-800 text-white'
  },
  biology: {
    label: 'Sinh học',
    shortLabel: 'Sinh học',
    description: 'Tế bào thực vật – động vật, Quang hợp, Tuần hoàn tim, Hô hấp phổi, Nhân đôi DNA và Quần thể rừng mưa nhiệt đới.',
    badgeCls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    accentHex: '#047857',
    ringCls: 'border-emerald-200 hover:border-emerald-400',
    solidBgCls: 'bg-emerald-700 hover:bg-emerald-800 text-white'
  }
};

export const REPORT_SECTION_LABELS = {
  objective: 'Mục tiêu thí nghiệm',
  observation: 'Hiện tượng quan sát',
  explanation: 'Giải thích hiện tượng',
  conclusion: 'Kết luận'
} as const;

export const EXPERIMENTS_INDEX: ExperimentMeta[] = [
  // === VẬT LÍ (6 bài trải đều lớp 6, 7, 8, 9) ===
  {
    id: 'khtn6-ly-lo-xo',
    grade: 6,
    subject: 'physics',
    lessonCode: 'Bài 42',
    title: 'Biến dạng của lò xo',
    subtitle: 'Khảo sát độ dãn lò xo tỉ lệ thuận với trọng lượng quả nặng',
    durationLabel: '1:20',
    highlightFormula: '\\Delta l = l - l_0 = \\frac{P}{k}',
    tags: ['Cơ học', 'Lực đàn hồi', 'Hooke']
  },
  {
    id: 'khtn7-ly-phan-xa-anh-sang',
    grade: 7,
    subject: 'physics',
    lessonCode: 'Bài 16',
    title: 'Phản xạ ánh sáng',
    subtitle: 'Kiểm chứng định luật phản xạ ánh sáng trên gương phẳng bằng tia laser 3D',
    durationLabel: '1:30',
    highlightFormula: "i' = i",
    tags: ['Quang học', 'Gương phẳng', 'Tia sáng']
  },
  {
    id: 'khtn8-ly-archimedes',
    grade: 8,
    subject: 'physics',
    lessonCode: 'Bài 17',
    title: 'Lực đẩy Archimedes',
    subtitle: 'Đo độ giảm số chỉ lực kế và trọng lượng phần nước tràn khi nhúng vật',
    durationLabel: '1:45',
    highlightFormula: 'F_A = d \\cdot V',
    tags: ['Chất lỏng', 'Lực đẩy', 'Khối lượng riêng']
  },
  {
    id: 'khtn8-ly-don-bay',
    grade: 8,
    subject: 'physics',
    lessonCode: 'Bài 19',
    title: 'Đòn bẩy và Moment lực',
    subtitle: 'Khảo sát điều kiện cân bằng đòn bẩy khi thay đổi lực và cánh tay đòn',
    durationLabel: '1:35',
    highlightFormula: 'F_1 \\cdot d_1 = F_2 \\cdot d_2',
    tags: ['Cơ học', 'Moment lực', 'Cân bằng']
  },
  {
    id: 'khtn9-ly-lang-kinh',
    grade: 9,
    subject: 'physics',
    lessonCode: 'Bài 7',
    title: 'Lăng kính và Tán sắc ánh sáng',
    subtitle: 'Tách chùm ánh sáng trắng qua lăng kính thủy tinh 60° thành dải quang phổ 7 màu',
    durationLabel: '1:40',
    highlightFormula: 'n(\\lambda_{\\text{tím}}) > n(\\lambda_{\\text{đỏ}})',
    tags: ['Quang học', 'Quang phổ', 'Khúc xạ']
  },
  {
    id: 'khtn9-ly-dinh-luat-ohm',
    grade: 9,
    subject: 'physics',
    lessonCode: 'Bài 11',
    title: 'Định luật Ohm và Biến trở',
    subtitle: 'Đo cường độ dòng điện I theo hiệu điện thế U và điện trở biến trở R',
    durationLabel: '1:50',
    highlightFormula: 'I = \\frac{U}{R}',
    tags: ['Điện học', 'Mạch điện', 'Công suất']
  },

  // === HÓA HỌC (5 bài trải đều lớp 6, 7, 8, 9) ===
  {
    id: 'khtn6-hoa-chuyen-the-nuoc',
    grade: 6,
    subject: 'chemistry',
    lessonCode: 'Bài 10',
    title: 'Sự chuyển thể của nước',
    subtitle: 'Theo dõi quá trình nước đá nóng chảy ở 0 °C và sôi bốc hơi ở 100 °C',
    durationLabel: '1:30',
    highlightFormula: '\\text{H}_2\\text{O}_{(r)} \\xrightarrow{0^\\circ\\text{C}} \\text{H}_2\\text{O}_{(l)} \\xrightarrow{100^\\circ\\text{C}} \\text{H}_2\\text{O}_{(k)}',
    tags: ['Thể của chất', 'Nóng chảy', 'Sôi']
  },
  {
    id: 'khtn7-hoa-nguyen-tu-bohr',
    grade: 7,
    subject: 'chemistry',
    lessonCode: 'Bài 2',
    title: 'Mô hình nguyên tử Rutherford–Bohr',
    subtitle: 'Quan sát hạt nhân proton–neutron và sự chuyển động electron trên các lớp vỏ K, L, M',
    durationLabel: '1:35',
    highlightFormula: 'Z = \\text{số } p = \\text{số } e',
    tags: ['Nguyên tử', 'Lớp vỏ electron', 'Bảng tuần hoàn']
  },
  {
    id: 'khtn8-hoa-bao-toan-khoi-luong',
    grade: 8,
    subject: 'chemistry',
    lessonCode: 'Bài 5',
    title: 'Định luật bảo toàn khối lượng',
    subtitle: 'Phản ứng tạo kết tủa trắng BaSO₄ trên cân điện tử kiểm chứng tổng khối lượng không đổi',
    durationLabel: '1:40',
    highlightFormula: '\\text{BaCl}_2 + \\text{Na}_2\\text{SO}_4 \\rightarrow \\text{BaSO}_4\\downarrow + 2\\text{NaCl}',
    tags: ['Phản ứng hóa học', 'Kết tủa', 'Cân điện tử']
  },
  {
    id: 'khtn8-hoa-thang-ph',
    grade: 8,
    subject: 'chemistry',
    lessonCode: 'Bài 9',
    title: 'Thang pH và Chỉ thị Acid – Base',
    subtitle: 'Nhúng giấy chỉ thị vạn năng vào 5 dung dịch quen thuộc để đọc màu và giá trị pH',
    durationLabel: '1:25',
    highlightFormula: '\\text{pH} < 7 \\text{ (Acid)} \\; | \\; \\text{pH} = 7 \\; | \\; \\text{pH} > 7 \\text{ (Base)}',
    tags: ['Acid', 'Base', 'Chỉ thị màu']
  },
  {
    id: 'khtn9-hoa-phan-ung-kim-loai',
    grade: 9,
    subject: 'chemistry',
    lessonCode: 'Bài 19',
    title: 'Dãy hoạt động hóa học kim loại',
    subtitle: 'So sánh tốc độ thoát khí H₂ của Zn, Fe và Cu khi tác dụng với dung dịch HCl',
    durationLabel: '1:45',
    highlightFormula: '\\text{Zn} + 2\\text{HCl} \\rightarrow \\text{ZnCl}_2 + \\text{H}_2\\uparrow',
    tags: ['Kim loại', 'Tốc độ phản ứng', 'Khí Hydrogen']
  },

  // === SINH HỌC (6 bài trải đều lớp 6, 7, 8, 9) ===
  {
    id: 'khtn6-sinh-te-bao',
    grade: 6,
    subject: 'biology',
    lessonCode: 'Bài 18',
    title: 'Cấu tạo tế bào Thực vật & Động vật',
    subtitle: 'So sánh 3D thành tế bào, lục lạp, không bào trung tâm, nhân và ti thể',
    durationLabel: '1:30',
    highlightFormula: '\\text{Tế bào} \\rightarrow \\text{Mô} \\rightarrow \\text{Cơ quan} \\rightarrow \\text{Cơ thể}',
    tags: ['Tế bào học', 'Bào quan', 'Kính hiển vi']
  },
  {
    id: 'khtn7-sinh-quang-hop',
    grade: 7,
    subject: 'biology',
    lessonCode: 'Bài 22',
    title: 'Quang hợp ở thực vật',
    subtitle: 'Mô phỏng dòng CO₂, H₂O và ánh sáng tạo glucose + O₂ trong lục lạp của mô lá 3D',
    durationLabel: '1:35',
    highlightFormula: '6\\text{CO}_2 + 6\\text{H}_2\\text{O} \\xrightarrow{\\text{Ánh sáng, Diệp lục}} \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2',
    tags: ['Trao đổi chất', 'Lục lạp', 'Khí khổng']
  },
  {
    id: 'khtn8-sinh-tuan-hoan',
    grade: 8,
    subject: 'biology',
    lessonCode: 'Bài 33',
    title: 'Tim và Hệ tuần hoàn máu',
    subtitle: 'Quan sát tim 4 ngăn co bóp và đường đi của hồng cầu trong hai vòng tuần hoàn',
    durationLabel: '1:45',
    highlightFormula: 'Q = \\text{Nhịp tim} \\times V_{\\text{tâm thu}}',
    tags: ['Cơ thể người', 'Tim mạch', 'Hồng cầu']
  },
  {
    id: 'khtn8-sinh-ho-hap',
    grade: 8,
    subject: 'biology',
    lessonCode: 'Bài 34',
    title: 'Hệ hô hấp và Cơ chế thông khí phổi',
    subtitle: 'Phối hợp nhịp nâng hạ cơ hoành và sự giãn nở phổi trong chu kì hít vào – thở ra',
    durationLabel: '1:30',
    highlightFormula: '\\text{Hít vào: } V_{\\text{lồng ngực}}\\uparrow \\Rightarrow P_{\\text{phổi}}\\downarrow',
    tags: ['Cơ thể người', 'Phổi', 'Cơ hoành']
  },
  {
    id: 'khtn9-sinh-dna',
    grade: 9,
    subject: 'biology',
    lessonCode: 'Bài 38',
    title: 'Cấu trúc xoắn kép DNA & Nhân đôi',
    subtitle: 'Khám phá nguyên tắc bổ sung A–T, G–C và cơ chế nhân đôi bán bảo toàn của DNA',
    durationLabel: '1:50',
    highlightFormula: 'A = T,\\quad G = C,\\quad N = 2A + 2G',
    tags: ['Di truyền học', 'Acid nucleic', 'Nucleotide']
  },
  {
    id: 'khtn9-sinh-quan-the-rung-mua',
    grade: 9,
    subject: 'biology',
    lessonCode: 'Bài 42',
    title: 'Quần thể sinh vật trên cạn ở rừng mưa nhiệt đới',
    subtitle: 'Khảo sát 3D mật độ cá thể, 3 kiểu phân bố không gian, nhóm tuổi và cơ chế tự điều chỉnh theo sức chứa K',
    durationLabel: '1:55',
    highlightFormula: 'D = \\frac{N}{S} \\;\\; (\\text{cá thể/ha})',
    tags: ['Sinh thái học', 'Quần thể', 'Rừng mưa nhiệt đới']
  }
];

export function findExperimentMeta(id: string): ExperimentMeta | undefined {
  return EXPERIMENTS_INDEX.find((e) => e.id === id);
}
