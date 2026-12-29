import type { IslandDef, IslandQuestion } from '../types/science';

export const ISLANDS: IslandDef[] = [
  // Vật lí (4 đảo)
  { id: 'island-p-mech', subject: 'physics', topicKey: 'phys-mechanics', name: 'Đảo Cơ Học', levelLabel: 'Vật lí · Lực & Đòn bẩy', themeColor: '#1d4ed8', accentHex: '#60a5fa', grades: [6, 8], keywords: ['lò xo', 'đòn bẩy', 'archimedes', 'lực'] },
  { id: 'island-p-opt', subject: 'physics', topicKey: 'phys-optics', name: 'Đảo Quang – Âm', levelLabel: 'Vật lí · Gương & Lăng kính', themeColor: '#0284c7', accentHex: '#38bdf8', grades: [7, 9], keywords: ['phản xạ', 'lăng kính', 'quang', 'tán sắc'] },
  { id: 'island-p-elec', subject: 'physics', topicKey: 'phys-electro', name: 'Đảo Điện – Từ', levelLabel: 'Vật lí · Định luật Ohm', themeColor: '#2563eb', accentHex: '#93c5fd', grades: [8, 9], keywords: ['ohm', 'điện', 'mạch', 'biến trở'] },
  { id: 'island-p-en', subject: 'physics', topicKey: 'phys-energy', name: 'Đảo Năng Lượng', levelLabel: 'Vật lí · Công & Công suất', themeColor: '#4338ca', accentHex: '#818cf8', grades: [6, 9], keywords: ['năng lượng', 'công suất', 'nhiệt'] },

  // Hóa học (4 đảo)
  { id: 'island-c-state', subject: 'chemistry', topicKey: 'chem-state', name: 'Đảo Thể Chất', levelLabel: 'Hóa học · Lớp 6', themeColor: '#d97706', accentHex: '#fbbf24', grades: [6], keywords: ['chuyển thể', 'nóng chảy', 'sôi'] },
  { id: 'island-c-atom', subject: 'chemistry', topicKey: 'chem-atom', name: 'Đảo Nguyên Tử', levelLabel: 'Hóa học · Lớp 7', themeColor: '#c2410c', accentHex: '#fb923c', grades: [7], keywords: ['nguyên tử', 'bohr', 'proton', 'electron'] },
  { id: 'island-c-react', subject: 'chemistry', topicKey: 'chem-react', name: 'Đảo Phản Ứng', levelLabel: 'Hóa học · Lớp 8', themeColor: '#dc2626', accentHex: '#f87171', grades: [8], keywords: ['bảo toàn', 'ph', 'acid', 'base'] },
  { id: 'island-c-metal', subject: 'chemistry', topicKey: 'chem-metal', name: 'Đảo Kim Loại', levelLabel: 'Hóa học · Lớp 9', themeColor: '#9a3412', accentHex: '#fdba74', grades: [9], keywords: ['kim loại', 'dãy hoạt động', 'hcl'] },

  // Sinh học (4 đảo)
  { id: 'island-b-cell', subject: 'biology', topicKey: 'bio-cell', name: 'Đảo Tế Bào', levelLabel: 'Sinh học · Lớp 6', themeColor: '#059669', accentHex: '#34d399', grades: [6], keywords: ['tế bào', 'lục lạp', 'ti thể'] },
  { id: 'island-b-plant', subject: 'biology', topicKey: 'bio-plant', name: 'Đảo Quang Hợp', levelLabel: 'Sinh học · Lớp 7', themeColor: '#15803d', accentHex: '#4ade80', grades: [7], keywords: ['quang hợp', 'lá', 'khí khổng'] },
  { id: 'island-b-body', subject: 'biology', topicKey: 'bio-body', name: 'Đảo Cơ Thể', levelLabel: 'Sinh học · Lớp 8', themeColor: '#0f766e', accentHex: '#2dd4bf', grades: [8], keywords: ['tim', 'tuần hoàn', 'hô hấp', 'phổi'] },
  { id: 'island-b-dna', subject: 'biology', topicKey: 'bio-dna', name: 'Đảo Di Truyền & Sinh Thái', levelLabel: 'Sinh học · Lớp 9', themeColor: '#047857', accentHex: '#6ee7b7', grades: [9], keywords: ['dna', 'nucleotide', 'nhân đôi', 'quần thể', 'rừng mưa', 'mật độ'] }
];

export const CURATED_ISLAND_QUESTIONS: IslandQuestion[] = [
  {
    id: 'isl-p-1',
    subject: 'physics',
    grade: 6,
    lessonCode: 'Bài 42',
    lessonTitle: 'Biến dạng của lò xo',
    q: 'Treo quả nặng $100\\text{ g}$ thì lò xo dãn $2\\text{ cm}$. Trong giới hạn đàn hồi, nếu treo quả nặng $300\\text{ g}$ thì lò xo dãn thêm bao nhiêu?',
    options: ['$4\\text{ cm}$', '$6\\text{ cm}$', '$8\\text{ cm}$', '$2\\text{ cm}$'],
    answer: 1,
    explanation: 'Độ dãn của lò xo tỉ lệ thuận với trọng lượng vật treo. Khối lượng tăng gấp 3 lần nên độ dãn tăng gấp 3 lần: $2 \\times 3 = 6\\text{ cm}$.'
  },
  {
    id: 'isl-p-2',
    subject: 'physics',
    grade: 7,
    lessonCode: 'Bài 16',
    lessonTitle: 'Phản xạ ánh sáng',
    q: 'Chiếu một tia sáng tới gương phẳng sao cho góc hợp bởi tia tới và mặt gương là $35^\\circ$. Góc phản xạ $i\'$ bằng bao nhiêu?',
    options: ['$35^\\circ$', '$55^\\circ$', '$70^\\circ$', '$90^\\circ$'],
    answer: 1,
    explanation: 'Góc tới $i = 90^\\circ - 35^\\circ = 55^\\circ$. Theo định luật phản xạ ánh sáng, $i\' = i = 55^\\circ$.'
  },
  {
    id: 'isl-p-3',
    subject: 'physics',
    grade: 8,
    lessonCode: 'Bài 17',
    lessonTitle: 'Lực đẩy Archimedes',
    q: 'Nhúng ngập hoàn toàn hai khối Nhôm và Đồng có cùng thể tích $100\\text{ cm}^3$ vào nước. So sánh lực đẩy Archimedes tác dụng lên hai khối:',
    options: ['Khối Đồng chịu lực đẩy lớn hơn', 'Khối Nhôm chịu lực đẩy lớn hơn', 'Hai khối chịu lực đẩy bằng nhau ($1\\text{ N}$)', 'Không có lực đẩy vì cả hai đều chìm'],
    answer: 2,
    explanation: 'Lực đẩy Archimedes $F_A = d \\cdot V$ chỉ phụ thuộc trọng lượng riêng của chất lỏng và thể tích phần chất lỏng bị chiếm chỗ, không phụ thuộc bản chất vật.'
  },
  {
    id: 'isl-p-4',
    subject: 'physics',
    grade: 9,
    lessonCode: 'Bài 11',
    lessonTitle: 'Định luật Ohm',
    q: 'Đặt hiệu điện thế $U = 12\\text{ V}$ vào hai đầu điện trở $R = 24\\,\\Omega$. Cường độ dòng điện chạy qua điện trở là:',
    options: ['$0,25\\text{ A}$', '$0,50\\text{ A}$', '$2,0\\text{ A}$', '$288\\text{ A}$'],
    answer: 1,
    explanation: 'Theo định luật Ohm: $I = \\frac{U}{R} = \\frac{12}{24} = 0,50\\text{ A}$.'
  },
  {
    id: 'isl-c-1',
    subject: 'chemistry',
    grade: 6,
    lessonCode: 'Bài 10',
    lessonTitle: 'Sự chuyển thể của nước',
    q: 'Trong suốt thời gian nước tinh khiết đang sôi ở áp suất khí quyển chuẩn, nhiệt độ của nước thay đổi thế nào?',
    options: ['Tăng liên tục trên $100^\\circ\\text{C}$', 'Giảm dần xuống $90^\\circ\\text{C}$', 'Giữ nguyên không đổi ở $100^\\circ\\text{C}$', 'Dao động giữa $80^\\circ\\text{C}$ và $100^\\circ\\text{C}$'],
    answer: 2,
    explanation: 'Trong suốt quá trình sôi, nhiệt lượng cung cấp dùng để chuyển nước từ thể lỏng sang thể hơi nên nhiệt độ giữ nguyên ở $100^\\circ\\text{C}$.'
  },
  {
    id: 'isl-c-2',
    subject: 'chemistry',
    grade: 7,
    lessonCode: 'Bài 2',
    lessonTitle: 'Mô hình nguyên tử Bohr',
    q: 'Nguyên tử Sodium ($\\text{Na}$) có số hiệu nguyên tử $Z = 11$. Phân bố electron trên các lớp vỏ (từ trong ra ngoài) là:',
    options: ['2, 9', '2, 8, 1', '2, 6, 3', '1, 8, 2'],
    answer: 1,
    explanation: 'Lớp K chứa tối đa 2e, lớp L tối đa 8e, còn lại 1e nằm ở lớp M ngoài cùng.'
  },
  {
    id: 'isl-c-3',
    subject: 'chemistry',
    grade: 8,
    lessonCode: 'Bài 9',
    lessonTitle: 'Thang pH',
    q: 'Nhúng giấy chỉ thị pH vạn năng vào dung dịch $\\text{NaOH}$, giấy chuyển màu tím đậm. Giá trị pH của dung dịch này nằm trong khoảng nào?',
    options: ['$\\text{pH} \\approx 1 - 2$', '$\\text{pH} = 7$', '$\\text{pH} \\approx 12 - 14$', '$\\text{pH} \\approx 4 - 5$'],
    answer: 2,
    explanation: '$\\text{NaOH}$ là dung dịch base (kiềm) mạnh nên có $\\text{pH} > 7$, thường từ 12 đến 14.'
  },
  {
    id: 'isl-c-4',
    subject: 'chemistry',
    grade: 9,
    lessonCode: 'Bài 19',
    lessonTitle: 'Dãy hoạt động kim loại',
    q: 'Cho 3 kim loại $\\text{Zn}, \\text{Fe}, \\text{Cu}$ lần lượt vào 3 ống nghiệm chứa dung dịch $\\text{HCl}$ loãng. Kim loại nào không có khí thoát ra?',
    options: ['Kẽm ($\\text{Zn}$)', 'Sắt ($\\text{Fe}$)', 'Đồng ($\\text{Cu}$)', 'Cả 3 đều thoát khí'],
    answer: 2,
    explanation: 'Trong dãy hoạt động hóa học, Đồng ($\\text{Cu}$) đứng sau Hydrogen nên không đẩy được $\\text{H}_2$ ra khỏi dung dịch $\\text{HCl}$.'
  },
  {
    id: 'isl-b-1',
    subject: 'biology',
    grade: 6,
    lessonCode: 'Bài 18',
    lessonTitle: 'Cấu tạo tế bào',
    q: 'Bào quan nào chỉ có ở tế bào Thực vật mà không có ở tế bào Động vật?',
    options: ['Nhân tế bào và ti thể', 'Màng tế bào và tế bào chất', 'Thành tế bào cellulose và lục lạp', 'Ribosome và màng sinh chất'],
    answer: 2,
    explanation: 'Tế bào thực vật có thêm thành tế bào bằng cellulose, lục lạp để quang hợp và không bào trung tâm lớn.'
  },
  {
    id: 'isl-b-2',
    subject: 'biology',
    grade: 7,
    lessonCode: 'Bài 22',
    lessonTitle: 'Quang hợp ở thực vật',
    q: 'Trong quá trình quang hợp ở cây xanh, khí nào được hấp thụ vào lá và khí nào được giải phóng ra ngoài?',
    options: ['Hấp thụ $\\text{O}_2$, thải $\\text{CO}_2$', 'Hấp thụ $\\text{CO}_2$, thải $\\text{O}_2$', 'Hấp thụ $\\text{N}_2$, thải $\\text{O}_2$', 'Hấp thụ hơi nước, thải $\\text{CO}_2$'],
    answer: 1,
    explanation: 'Quang hợp sử dụng $\\text{CO}_2$ và $\\text{H}_2\\text{O}$ dưới ánh sáng mặt trời để tạo glucose và giải phóng khí $\\text{O}_2$.'
  },
  {
    id: 'isl-b-3',
    subject: 'biology',
    grade: 8,
    lessonCode: 'Bài 33',
    lessonTitle: 'Hệ tuần hoàn máu',
    q: 'Ở vòng tuần hoàn nhỏ của người, máu được bơm từ tâm thất phải đi tới cơ quan nào để trao đổi khí?',
    options: ['Thận', 'Gan', 'Phổi', 'Não'],
    answer: 2,
    explanation: 'Vòng tuần hoàn nhỏ đưa máu giàu $\\text{CO}_2$ từ tâm thất phải theo động mạch phổi tới phổi để nhận $\\text{O}_2$ rồi trở về tâm nhĩ trái.'
  },
  {
    id: 'isl-b-4',
    subject: 'biology',
    grade: 9,
    lessonCode: 'Bài 38',
    lessonTitle: 'Cấu trúc DNA',
    q: 'Một đoạn mạch đơn DNA có trình tự nucleotide là $-A-T-G-C-G-$. Trình tự của đoạn mạch bổ sung tương ứng là:',
    options: ['$-A-T-G-C-G-$', '$-T-A-C-G-C-$', '$-U-A-C-G-C-$', '$-G-C-A-T-A-$'],
    answer: 1,
    explanation: 'Theo nguyên tắc bổ sung trên DNA, $A$ liên kết với $T$ và $G$ liên kết với $C$, do đó mạch bổ sung là $-T-A-C-G-C-$.'
  }
];
