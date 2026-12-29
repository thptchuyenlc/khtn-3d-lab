import type { ExperimentDetail } from '../types/science';
import { EXPERIMENTS_INDEX } from './experimentsIndex';

const metaMap = new Map(EXPERIMENTS_INDEX.map((m) => [m.id, m]));

function withMeta(
  id: string,
  detail: Omit<ExperimentDetail, keyof (typeof EXPERIMENTS_INDEX)[number]>
): ExperimentDetail {
  const base = metaMap.get(id);
  if (!base) throw new Error(`Missing experiment metadata for ${id}`);
  return { ...base, ...detail };
}

export const EXPERIMENT_DETAILS: Record<string, ExperimentDetail> = {
  'khtn6-ly-lo-xo': withMeta('khtn6-ly-lo-xo', {
    shortParagraph:
      'Treo lần lượt các quả nặng $50\\text{ g}$ vào một lò xo xoắn gắn cạnh thước chia vạch milimét. Thay đổi khối lượng quả nặng $m$ và độ cứng $k$ để quan sát sự tăng chiều dài $l$ và độ biến dạng $\\Delta l = l - l_0$.',
    conclusionParagraph:
      'Trong giới hạn đàn hồi, độ dãn của lò xo tỉ lệ thuận với trọng lượng (độ lớn lực kéo) tác dụng lên nó: $\\Delta l = \\frac{P}{k}$. Lò xo có độ cứng $k$ càng lớn thì dãn càng ít dưới cùng một lực.',
    equipment: [
      'Giá thí nghiệm thẳng đứng',
      'Lò xo xoắn đàn hồi ($l_0 = 10\\text{ cm}$)',
      'Bộ quả nặng $50\\text{ g}$ (tối đa $500\\text{ g}$)',
      'Thước đo chia vạch cm / mm'
    ],
    readings: [
      { id: 'a', shortLabel: 'Bước a', label: 'a) Chưa treo vật ($0\\text{ g}$)', valueLabel: '0,0 cm', stateLabel: 'Chiều dài tự nhiên $l_0 = 10\\text{ cm}$', caption: 'Lò xo ở trạng thái tự nhiên chưa biến dạng.' },
      { id: 'b', shortLabel: 'Bước b', label: 'b) Treo quả nặng $200\\text{ g}$', valueLabel: '4,0 cm', stateLabel: 'Trọng lượng $P = 2,0\\text{ N}$', caption: 'Lò xo dãn thêm $4,0\\text{ cm}$ đạt chiều dài $14,0\\text{ cm}$ với $k = 50\\text{ N/m}$.' },
      { id: 'c', shortLabel: 'Bước c', label: 'c) Treo quả nặng $400\\text{ g}$', valueLabel: '8,0 cm', stateLabel: 'Trọng lượng $P = 4,0\\text{ N}$', caption: 'Khi lực kéo tăng gấp đôi, độ dãn $\\Delta l$ cũng tăng đúng gấp đôi ($8,0\\text{ cm}$).' }
    ],
    equations: [
      { label: 'Độ biến dạng lò xo', tex: '\\Delta l = l - l_0' },
      { label: 'Liên hệ lực đàn hồi (Định luật Hooke)', tex: 'F_{\\text{đh}} = k \\cdot \\Delta l = P = 10 \\cdot m' }
    ],
    controls: [
      { type: 'slider', key: 'massG', label: 'Khối lượng quả nặng (m)', unit: 'g', min: 0, max: 500, step: 50, defaultValue: 200 },
      { type: 'slider', key: 'stiffness', label: 'Độ cứng lò xo (k)', unit: 'N/m', min: 25, max: 100, step: 5, defaultValue: 50 }
    ],
    storyboard: [
      { timeRange: '0:00 – 0:25', title: 'Đo chiều dài tự nhiên', narration: 'Ghi nhận chiều dài ban đầu $l_0 = 10\\text{ cm}$ của lò xo khi chưa treo vật nặng.', stepId: 'a', visualCue: 'Vạch kim chỉ ngay mốc 10 cm trên thước.' },
      { timeRange: '0:25 – 0:55', title: 'Treo quả nặng 200 g', narration: 'Treo vật nặng $200\\text{ g}$ ($P = 2\\text{ N}$), lò xo dao động nhẹ rồi cân bằng ở vị trí dãn $4,0\\text{ cm}$.', stepId: 'b', visualCue: 'Các vòng xoắn giãn đều, mũi tên trọng lực hướng xuống.' },
      { timeRange: '0:55 – 1:20', title: 'Tăng gấp đôi tải trọng lên 400 g', narration: 'Khi treo $400\\text{ g}$ ($P = 4\\text{ N}$), độ dãn đạt $8,0\\text{ cm}$, chứng tỏ $\\Delta l$ tỉ lệ thuận với $P$.', stepId: 'c', visualCue: 'So sánh tỉ số $P/\\Delta l$ không đổi.' }
    ],
    defaultReportTable: {
      columns: [
        { key: 'trial', label: 'Lần đo', editable: false },
        { key: 'mass', label: 'Khối lượng m (g)', editable: true },
        { key: 'weight', label: 'Trọng lượng P (N)', editable: true },
        { key: 'dl', label: 'Độ dãn Δl (cm)', editable: true }
      ],
      rows: [
        { id: 'r1', cells: { trial: 'Lần 1', mass: '0', weight: '0', dl: '' } },
        { id: 'r2', cells: { trial: 'Lần 2', mass: '200', weight: '', dl: '' } },
        { id: 'r3', cells: { trial: 'Lần 3', mass: '400', weight: '', dl: '' } }
      ]
    },
    defaultCalculations: [
      { id: 'c1', label: 'Tính độ cứng k của lò xo', formulaHint: 'k = P / Δl (đổi Δl sang mét)', unit: 'N/m' }
    ]
  }),

  'khtn7-ly-phan-xa-anh-sang': withMeta('khtn7-ly-phan-xa-anh-sang', {
    shortParagraph:
      'Chiếu chùm tia laser hẹp tới mặt gương phẳng đặt nằm ngang tại điểm tới $I$ với đường pháp tuyến $IN$ vuông góc mặt gương. Xoay nguồn sáng để thay đổi góc tới $i$ từ $10^\\circ$ đến $80^\\circ$ và đọc góc phản xạ $i\'$ trên thước đo góc.',
    conclusionParagraph:
      'Tia phản xạ nằm trong mặt phẳng tới và ở bên kia pháp tuyến so với tia tới. Góc phản xạ luôn bằng góc tới: $i\' = i$.',
    equipment: [
      'Gương phẳng đặt cố định',
      'Nguồn phát tia laser hẹp gắn cần xoay',
      'Thước đo góc bán nguyệt ($0^\\circ - 90^\\circ$)',
      'Đường pháp tuyến chuẩn $IN$'
    ],
    readings: [
      { id: 'a', shortLabel: 'Bước a', label: 'a) Góc tới $i = 20^\\circ$', valueLabel: "i' = 20°", stateLabel: 'Phản xạ góc hẹp', caption: 'Chiếu tia tới lệch pháp tuyến $20^\\circ$, tia phản xạ đối xứng tạo góc $20^\\circ$.' },
      { id: 'b', shortLabel: 'Bước b', label: 'b) Góc tới $i = 45^\\circ$', valueLabel: "i' = 45°", stateLabel: 'Góc hợp hai tia = 90°', caption: 'Khi $i = 45^\\circ$, tia tới và tia phản xạ vuông góc với nhau ($i + i\' = 90^\\circ$).' },
      { id: 'c', shortLabel: 'Bước c', label: 'c) Góc tới $i = 65^\\circ$', valueLabel: "i' = 65°", stateLabel: 'Phản xạ góc rộng', caption: 'Tăng góc tới lên $65^\\circ$, tia phản xạ mở rộng tương ứng đúng $65^\\circ$.' }
    ],
    equations: [
      { label: 'Định luật phản xạ ánh sáng', tex: "i' = i" },
      { label: 'Góc hợp bởi tia tới và tia phản xạ', tex: "\\alpha = i + i' = 2i" }
    ],
    controls: [
      { type: 'slider', key: 'angleDeg', label: 'Góc tới (i)', unit: '°', min: 10, max: 80, step: 1, defaultValue: 45 },
      { type: 'toggle', key: 'showNormal', label: 'Hiển thị pháp tuyến IN', onLabel: 'Đang hiện', offLabel: 'Đang ẩn', defaultValue: true }
    ],
    storyboard: [
      { timeRange: '0:00 – 0:30', title: 'Thiết lập gương và góc tới 20°', narration: 'Đặt gương phẳng trùng vạch $0^\\circ$ ngang và dựng pháp tuyến $IN$ tại điểm tới $I$. Chiếu tia laser ở góc tới $20^\\circ$.', stepId: 'a', visualCue: 'Tia đỏ tới gương và bật ra đối xứng.' },
      { timeRange: '0:30 – 1:00', title: 'Trường hợp đặc biệt i = 45°', narration: 'Xoay nguồn laser đến $45^\\circ$. Tia phản xạ cũng ở $45^\\circ$, tạo thành góc vuông $90^\\circ$ giữa hai tia.', stepId: 'b', visualCue: 'Cung đo góc hai bên bằng nhau chính xác.' },
      { timeRange: '1:00 – 1:30', title: 'Kiểm chứng góc tới lớn 65°', narration: 'Tiếp tục tăng góc tới lên $65^\\circ$, góc phản xạ vẫn bằng $65^\\circ$, khẳng định $i\' = i$.', stepId: 'c', visualCue: 'Tia sáng lướt sát gương hơn khi góc tới tăng.' }
    ],
    defaultReportTable: {
      columns: [
        { key: 'trial', label: 'Lần đo', editable: false },
        { key: 'i', label: 'Góc tới i (°)', editable: true },
        { key: 'ip', label: "Góc phản xạ i' (°)", editable: true },
        { key: 'sum', label: "Góc SI–IR (°)", editable: true }
      ],
      rows: [
        { id: 'r1', cells: { trial: 'Lần 1', i: '20', ip: '', sum: '' } },
        { id: 'r2', cells: { trial: 'Lần 2', i: '45', ip: '', sum: '' } },
        { id: 'r3', cells: { trial: 'Lần 3', i: '65', ip: '', sum: '' } }
      ]
    },
    defaultCalculations: [
      { id: 'c1', label: 'Tính góc hợp bởi tia tới và mặt gương khi i = 45°', formulaHint: '90° - i', unit: '°' }
    ]
  }),

  'khtn8-ly-archimedes': withMeta('khtn8-ly-archimedes', {
    shortParagraph:
      'Treo một khối kim loại thể tích $100\\text{ cm}^3$ vào lực kế rồi hạ từ từ vào bình tràn chứa đầy nước ($d = 10\\,000\\text{ N/m}^3$). Quan sát số chỉ lực kế giảm dần khi độ ngập tăng và so sánh với phần nước tràn sang cốc chia vạch.',
    conclusionParagraph:
      'Một vật nhúng trong chất lỏng bị chất lỏng đẩy thẳng đứng từ dưới lên với lực có độ lớn bằng trọng lượng phần chất lỏng mà vật chiếm chỗ: $F_A = d \\cdot V$.',
    equipment: [
      'Lực kế lò xo treo trên giá',
      'Khối kim loại ($V = 100\\text{ cm}^3$): Nhôm / Sắt / Đồng',
      'Bình tràn chứa nước nguyên chất',
      'Cốc chia vạch hứng nước tràn'
    ],
    readings: [
      { id: 'a', shortLabel: 'Bước a', label: 'a) Vật treo trong không khí', valueLabel: 'F_A = 0,00 N', stateLabel: 'Độ ngập 0%', caption: 'Lực kế chỉ đúng trọng lượng $P$ của vật trong không khí.' },
      { id: 'b', shortLabel: 'Bước b', label: 'b) Nhúng ngập 50% thể tích', valueLabel: 'F_A = 0,50 N', stateLabel: 'Nước tràn 50 mL', caption: 'Vật chiếm chỗ $50\\text{ cm}^3$ nước, lực đẩy Archimedes $F_A = 0,50\\text{ N}$.' },
      { id: 'c', shortLabel: 'Bước c', label: 'c) Nhúng ngập hoàn toàn 100%', valueLabel: 'F_A = 1,00 N', stateLabel: 'Nước tràn 100 mL', caption: 'Vật chìm hoàn toàn chiếm $100\\text{ cm}^3$, $F_A = 1,00\\text{ N}$ không phụ thuộc chất liệu khối.' }
    ],
    equations: [
      { label: 'Độ lớn lực đẩy Archimedes', tex: 'F_A = P - P_{\\text{nhúng}} = d \\cdot V' },
      { label: 'Trọng lượng riêng của nước', tex: 'd_{\\text{nước}} = 10\\,000\\text{ N/m}^3' }
    ],
    controls: [
      { type: 'slider', key: 'submergePct', label: 'Tỉ lệ nhúng ngập', unit: '%', min: 0, max: 100, step: 5, defaultValue: 50 },
      {
        type: 'select',
        key: 'material',
        label: 'Vật liệu khối (V = 100 cm³)',
        options: [
          { value: 'al', label: 'Nhôm (P = 2,7 N)' },
          { value: 'fe', label: 'Sắt (P = 7,8 N)' },
          { value: 'cu', label: 'Đồng (P = 8,9 N)' }
        ],
        defaultValue: 'fe'
      }
    ],
    storyboard: [
      { timeRange: '0:00 – 0:35', title: 'Cân trọng lượng trong không khí', narration: 'Treo khối kim loại thể tích $100\\text{ cm}^3$ ngoài không khí để ghi nhận trọng lượng ban đầu $P$.', stepId: 'a', visualCue: 'Khối kim loại treo trên mặt bình tràn, cốc hứng rỗng.' },
      { timeRange: '0:35 – 1:10', title: 'Hạ vật ngập một nửa', narration: 'Khi vật ngập 50%, $50\\text{ mL}$ nước tràn sang cốc đo và số chỉ lực kế giảm đi đúng $0,50\\text{ N}$.', stepId: 'b', visualCue: 'Dòng nước chảy qua vòi bình tràn.' },
      { timeRange: '1:10 – 1:45', title: 'Nhúng ngập hoàn toàn', narration: 'Nhúng ngập 100%, nước tràn $100\\text{ mL}$, $F_A = 1,00\\text{ N}$ đúng bằng trọng lượng nước bị chiếm chỗ.', stepId: 'c', visualCue: 'Mũi tên lực đẩy $F_A$ hướng thẳng đứng lên trên.' }
    ],
    defaultReportTable: {
      columns: [
        { key: 'stage', label: 'Trạng thái', editable: false },
        { key: 'p', label: 'Số chỉ lực kế (N)', editable: true },
        { key: 'v', label: 'Nước tràn V (mL)', editable: true },
        { key: 'fa', label: 'Lực đẩy F_A (N)', editable: true }
      ],
      rows: [
        { id: 'r1', cells: { stage: 'Ngoài không khí', p: '', v: '0', fa: '0' } },
        { id: 'r2', cells: { stage: 'Ngập 50%', p: '', v: '', fa: '' } },
        { id: 'r3', cells: { stage: 'Ngập 100%', p: '', v: '', fa: '' } }
      ]
    },
    defaultCalculations: [
      { id: 'c1', label: 'Kiểm chứng F_A = d · V khi ngập 100%', formulaHint: '10000 × (100 × 10⁻⁶)', unit: 'N' }
    ]
  }),

  'khtn8-ly-don-bay': withMeta('khtn8-ly-don-bay', {
    shortParagraph:
      'Đặt thanh đòn bẩy chia vạch trên trục quay cố định $O$. Treo các quả nặng hai bên trái ($F_1, d_1$) và phải ($F_2, d_2$) để quan sát chiều quay và tìm điều kiện thanh nằm ngang cân bằng.',
    conclusionParagraph:
      'Đòn bẩy cân bằng nằm ngang khi moment lực làm quay ngược chiều kim đồng hồ bằng moment lực làm quay cùng chiều kim đồng hồ: $F_1 \\cdot d_1 = F_2 \\cdot d_2$.',
    equipment: [
      'Thanh đòn bẩy nhôm chia vạch đối xứng',
      'Trục quay ít ma sát cố định trên đế',
      'Bộ quả nặng móc treo ($1\\text{ N} - 6\\text{ N}$)'
    ],
    readings: [
      { id: 'a', shortLabel: 'Bước a', label: 'a) Mất cân bằng nghiêng trái', valueLabel: 'ΔM = +0,40 N·m', stateLabel: 'Quay ngược chiều kim đồng hồ', caption: '$F_1 = 4\\text{ N}$ tại $d_1 = 20\\text{ cm}$ lớn hơn $F_2 = 2\\text{ N}$ tại $d_2 = 20\\text{ cm}$.' },
      { id: 'b', shortLabel: 'Bước b', label: 'b) Cân bằng đòn bẩy', valueLabel: 'ΔM = 0,00 N·m', stateLabel: 'Cân bằng nằm ngang', caption: 'Dịch vật phải ra $d_2 = 40\\text{ cm}$: $4 \\times 0,2 = 2 \\times 0,4 = 0,8\\text{ N}\\cdot\\text{m}$.' },
      { id: 'c', shortLabel: 'Bước c', label: 'c) Nghiêng sang phải', valueLabel: 'ΔM = −0,40 N·m', stateLabel: 'Quay cùng chiều kim đồng hồ', caption: 'Tăng $F_2 = 3\\text{ N}$ tại $d_2 = 40\\text{ cm}$ làm moment bên phải thắng thế.' }
    ],
    equations: [
      { label: 'Moment lực', tex: 'M = F \\cdot d' },
      { label: 'Điều kiện cân bằng đòn bẩy', tex: 'F_1 \\cdot d_1 = F_2 \\cdot d_2' }
    ],
    controls: [
      { type: 'slider', key: 'f1', label: 'Lực bên trái (F₁)', unit: 'N', min: 1, max: 6, step: 1, defaultValue: 4 },
      { type: 'slider', key: 'd1', label: 'Cánh tay đòn trái (d₁)', unit: 'cm', min: 10, max: 40, step: 5, defaultValue: 20 },
      { type: 'slider', key: 'f2', label: 'Lực bên phải (F₂)', unit: 'N', min: 1, max: 6, step: 1, defaultValue: 2 },
      { type: 'slider', key: 'd2', label: 'Cánh tay đòn phải (d₂)', unit: 'cm', min: 10, max: 40, step: 5, defaultValue: 40 }
    ],
    storyboard: [
      { timeRange: '0:00 – 0:30', title: 'Cánh tay đòn bằng nhau, lực lệch nhau', narration: 'Treo $4\\text{ N}$ bên trái và $2\\text{ N}$ bên phải cùng cách trục $20\\text{ cm}$; đòn bẩy nghiêng hẳn về bên trái.', stepId: 'a', visualCue: 'Thanh nghiêng trái, moment trái lớn hơn.' },
      { timeRange: '0:30 – 1:05', title: 'Dịch chuyển cánh tay đòn tìm cân bằng', narration: 'Dịch vật $2\\text{ N}$ ra xa gấp đôi ($40\\text{ cm}$), tích $F_1 d_1 = F_2 d_2 = 0,8\\text{ N}\\cdot\\text{m}$, thanh nằm ngang cân bằng.', stepId: 'b', visualCue: 'Chỉ báo cân bằng sáng màu xanh.' },
      { timeRange: '1:05 – 1:35', title: 'Tăng tải bên phải', narration: 'Tăng lực bên phải lên $3\\text{ N}$ ở $40\\text{ cm}$, moment phải đạt $1,2\\text{ N}\\cdot\\text{m}$ kéo thanh nghiêng phải.', stepId: 'c', visualCue: 'Thanh quay theo chiều kim đồng hồ.' }
    ],
    defaultReportTable: {
      columns: [
        { key: 'case', label: 'Trường hợp', editable: false },
        { key: 'm1', label: 'M₁ = F₁·d₁ (N·m)', editable: true },
        { key: 'm2', label: 'M₂ = F₂·d₂ (N·m)', editable: true },
        { key: 'state', label: 'Trạng thái thanh', editable: true }
      ],
      rows: [
        { id: 'r1', cells: { case: 'Bước a', m1: '', m2: '', state: '' } },
        { id: 'r2', cells: { case: 'Bước b', m1: '', m2: '', state: '' } },
        { id: 'r3', cells: { case: 'Bước c', m1: '', m2: '', state: '' } }
      ]
    },
    defaultCalculations: [
      { id: 'c1', label: 'Tính d₂ cần thiết để cân bằng khi F₁ = 6 N, d₁ = 15 cm, F₂ = 3 N', formulaHint: 'd₂ = (F₁ · d₁) / F₂', unit: 'cm' }
    ]
  }),

  'khtn9-ly-lang-kinh': withMeta('khtn9-ly-lang-kinh', {
    shortParagraph:
      'Chiếu chùm tia sáng trắng hẹp vào mặt bên của một lăng kính thủy tinh tam giác đều (góc chiết quang $A = 60^\\circ$). Điều chỉnh góc tới và chiết suất vật liệu để quan sát hiện tượng khúc xạ lệch về đáy và tán sắc thành 7 màu cầu vồng.',
    conclusionParagraph:
      'Ánh sáng trắng là hỗn hợp của nhiều ánh sáng đơn sắc có màu biến thiên liên tục từ đỏ đến tím. Chiết suất thủy tinh với ánh sáng tím lớn nhất nên tia tím lệch về đáy nhiều nhất, tia đỏ lệch ít nhất.',
    equipment: [
      'Nguồn đèn phát khe sáng trắng song song',
      'Lăng kính thủy tinh quang học góc $60^\\circ$',
      'Màn hứng quang phổ màu trắng'
    ],
    readings: [
      { id: 'a', shortLabel: 'Bước a', label: 'a) Chùm sáng tới mặt bên', valueLabel: 'i = 35°', stateLabel: 'Khúc xạ nhẹ', caption: 'Ánh sáng đi từ không khí vào thủy tinh bị khúc xạ lệch lại gần pháp tuyến.' },
      { id: 'b', shortLabel: 'Bước b', label: 'b) Góc tới chuẩn $48^\\circ$', valueLabel: 'i = 48°', stateLabel: 'Tán sắc 7 màu rõ nét', caption: 'Trên màn hiện dải quang phổ liên tục: Đỏ, Cam, Vàng, Lục, Lam, Chàm, Tím.' },
      { id: 'c', shortLabel: 'Bước c', label: 'c) Thủy tinh chiết suất cao', valueLabel: 'n = 1,72', stateLabel: 'Dải màu mở rộng cực đại', caption: 'Tăng chiết suất lăng kính làm góc lệch và bề rộng dải quang phổ tăng mạnh.' }
    ],
    equations: [
      { label: 'Định luật khúc xạ Snell', tex: 'n_1 \\sin i = n_2 \\sin r' },
      { label: 'Thứ tự chiết suất theo bước sóng', tex: 'n_{\\text{đỏ}} < n_{\\text{vàng}} < n_{\\text{lục}} < n_{\\text{tím}}' }
    ],
    controls: [
      { type: 'slider', key: 'incidence', label: 'Góc tới chùm sáng', unit: '°', min: 30, max: 65, step: 1, defaultValue: 48 },
      { type: 'slider', key: 'dispersion', label: 'Chiết suất lăng kính (n)', unit: '', min: 1.45, max: 1.75, step: 0.03, defaultValue: 1.56 }
    ],
    storyboard: [
      { timeRange: '0:00 – 0:30', title: 'Chiếu chùm sáng trắng hẹp', narration: 'Chùm sáng trắng đi qua khe hẹp đập vào mặt bên của lăng kính tam giác đều.', stepId: 'a', visualCue: 'Chùm tia trắng sắc nét hướng vào mặt thủy tinh.' },
      { timeRange: '0:30 – 1:10', title: 'Tách 7 dải màu quang phổ', narration: 'Sau hai lần khúc xạ, chùm tia ló lệch về phía đáy lăng kính và tách thành dải 7 màu từ Đỏ (trên) đến Tím (dưới).', stepId: 'b', visualCue: 'Quạt 7 tia sáng chiếu rực rỡ lên màn hứng.' },
      { timeRange: '1:10 – 1:40', title: 'Ảnh hưởng của chiết suất', narration: 'Dùng thủy tinh flint chiết suất cao hơn làm tia tím lệch sâu hơn rõ rệt, kéo rộng dải quang phổ.', stepId: 'c', visualCue: 'Khoảng cách Đỏ – Tím trên màn nới rộng.' }
    ],
    defaultReportTable: {
      columns: [
        { key: 'color', label: 'Ánh sáng đơn sắc', editable: false },
        { key: 'pos', label: 'Vị trí trên màn (trên/dưới)', editable: true },
        { key: 'dev', label: 'Mức độ lệch về đáy', editable: true }
      ],
      rows: [
        { id: 'r1', cells: { color: 'Màu Đỏ', pos: '', dev: '' } },
        { id: 'r2', cells: { color: 'Màu Lục', pos: '', dev: '' } },
        { id: 'r3', cells: { color: 'Màu Tím', pos: '', dev: '' } }
      ]
    },
    defaultCalculations: [
      { id: 'c1', label: 'Giải thích vì sao tia tím lệch nhiều hơn tia đỏ', formulaHint: 'So sánh n_tím và n_đỏ trong thủy tinh', unit: '' }
    ]
  }),

  'khtn9-ly-dinh-luat-ohm': withMeta('khtn9-ly-dinh-luat-ohm', {
    shortParagraph:
      'Lắp mạch điện kín gồm nguồn điện một chiều điều chỉnh được hiệu điện thế $U$, biến trở con chạy chỉnh điện trở $R$, bóng đèn hiển thị, Ampe kế mắc nối tiếp và Vôn kế mắc song song.',
    conclusionParagraph:
      'Cường độ dòng điện chạy qua dây dẫn tỉ lệ thuận với hiệu điện thế đặt vào hai đầu dây và tỉ lệ nghịch với điện trở của dây: $I = \\frac{U}{R}$.',
    equipment: [
      'Nguồn điện DC điều chỉnh ($1,5\\text{ V} - 12\\text{ V}$)',
      'Biến trở con chạy ($5\\,\\Omega - 50\\,\\Omega$)',
      'Ampe kế, Vôn kế, bóng đèn và khóa K'
    ],
    readings: [
      { id: 'a', shortLabel: 'Bước a', label: 'a) $U = 3,0\\text{ V},\\; R = 15\\,\\Omega$', valueLabel: 'I = 0,20 A', stateLabel: 'Đèn sáng mờ', caption: 'Dòng điện nhỏ chạy qua mạch, hạt tải điện di chuyển chậm.' },
      { id: 'b', shortLabel: 'Bước b', label: 'b) $U = 6,0\\text{ V},\\; R = 15\\,\\Omega$', valueLabel: 'I = 0,40 A', stateLabel: 'Đèn sáng vừa', caption: 'Giữ nguyên $R$, tăng $U$ gấp đôi thì $I$ tăng đúng gấp đôi ($0,40\\text{ A}$).' },
      { id: 'c', shortLabel: 'Bước c', label: 'c) $U = 9,0\\text{ V},\\; R = 10\\,\\Omega$', valueLabel: 'I = 0,90 A', stateLabel: 'Đèn sáng mạnh', caption: 'Tăng $U$ và giảm $R$ làm cường độ dòng điện và độ sáng đèn tăng vọt.' }
    ],
    equations: [
      { label: 'Định luật Ohm', tex: 'I = \\frac{U}{R}' },
      { label: 'Công suất điện tiêu thụ', tex: 'P = U \\cdot I = \\frac{U^2}{R}' }
    ],
    controls: [
      { type: 'slider', key: 'voltage', label: 'Hiệu điện thế (U)', unit: 'V', min: 1.5, max: 12, step: 0.5, defaultValue: 6 },
      { type: 'slider', key: 'resistance', label: 'Điện trở biến trở (R)', unit: 'Ω', min: 5, max: 50, step: 5, defaultValue: 15 },
      { type: 'toggle', key: 'switchClosed', label: 'Khóa K', onLabel: 'Đóng mạch', offLabel: 'Ngắt mạch', defaultValue: true }
    ],
    storyboard: [
      { timeRange: '0:00 – 0:35', title: 'Đóng mạch ở 3 V – 15 Ω', narration: 'Đóng khóa K, nguồn cung cấp $3,0\\text{ V}$ qua điện trở $15\\,\\Omega$, kim Ampe kế chỉ $0,20\\text{ A}$.', stepId: 'a', visualCue: 'Các hạt điện tích chạy chậm đều quanh vòng dây.' },
      { timeRange: '0:35 – 1:10', title: 'Tăng hiệu điện thế lên 6 V', narration: 'Tăng nguồn lên $6,0\\text{ V}$ giữ nguyên $R = 15\\,\\Omega$, $I$ tăng gấp đôi thành $0,40\\text{ A}$, đèn sáng rõ hơn.', stepId: 'b', visualCue: 'Kim đồng hồ quay sang phải, bóng đèn sáng ấm.' },
      { timeRange: '1:10 – 1:50', title: 'Dịch con chạy giảm điện trở còn 10 Ω', narration: 'Đặt $U = 9,0\\text{ V}$ và kéo con chạy giảm $R$ còn $10\\,\\Omega$, dòng điện đạt $0,90\\text{ A}$, công suất $8,1\\text{ W}$.', stepId: 'c', visualCue: 'Bóng đèn tỏa sáng rực rỡ, dòng hạt chảy nhanh.' }
    ],
    defaultReportTable: {
      columns: [
        { key: 'trial', label: 'Lần đo', editable: false },
        { key: 'u', label: 'U (V)', editable: true },
        { key: 'r', label: 'R (Ω)', editable: true },
        { key: 'i', label: 'I (A)', editable: true }
      ],
      rows: [
        { id: 'r1', cells: { trial: 'Lần 1', u: '3,0', r: '15', i: '' } },
        { id: 'r2', cells: { trial: 'Lần 2', u: '6,0', r: '15', i: '' } },
        { id: 'r3', cells: { trial: 'Lần 3', u: '9,0', r: '10', i: '' } }
      ]
    },
    defaultCalculations: [
      { id: 'c1', label: 'Tính công suất điện ở lần đo 3', formulaHint: 'P = U · I', unit: 'W' }
    ]
  }),

  // === HÓA HỌC ===
  'khtn6-hoa-chuyen-the-nuoc': withMeta('khtn6-hoa-chuyen-the-nuoc', {
    shortParagraph:
      'Đặt cốc thủy tinh chứa nước đá ở $0^\\circ\\text{C}$ lên kiềng ba chân có lưới tản nhiệt và bật đèn cồn đun nóng. Quan sát sự thay đổi trạng thái từ rắn → lỏng → hơi và đường tăng nhiệt độ trên nhiệt kế thủy ngân.',
    conclusionParagraph:
      'Nước có thể chuyển đổi qua lại giữa 3 thể rắn, lỏng, hơi khi thay đổi nhiệt độ. Đây là sự chuyển thể (biến đổi vật lí), không tạo ra chất mới.',
    equipment: [
      'Cốc thủy tinh chịu nhiệt 250 mL chứa nước đá',
      'Đèn cồn phòng thí nghiệm',
      'Kiềng ba chân sắt và lưới tản nhiệt',
      'Giá thí nghiệm kẹp nhiệt kế ($-10^\\circ\\text{C}$ đến $110^\\circ\\text{C}$)'
    ],
    readings: [
      { id: 'a', shortLabel: 'Bước a', label: 'a) Nước đá ở $0^\\circ\\text{C}$', valueLabel: '0,0 °C', stateLabel: 'Thể rắn (đang tan chậm)', caption: 'Khối nước đá nằm trong cốc ở $0^\\circ\\text{C}$, đèn cồn chưa bật.' },
      { id: 'b', shortLabel: 'Bước b', label: 'b) Nước lỏng đang đun nóng', valueLabel: '45,0 °C', stateLabel: 'Thể lỏng (đá đã tan hết)', caption: 'Bật đèn cồn, đá tan hoàn toàn thành nước lỏng, cột thủy ngân dâng đều.' },
      { id: 'c', shortLabel: 'Bước c', label: 'c) Nước sôi ở $100^\\circ\\text{C}$', valueLabel: '100,0 °C', stateLabel: 'Lỏng ↔ Hơi (Đang sôi mạnh)', caption: 'Bọt khí nổi mạnh từ đáy cốc, hơi nước bay lên, nhiệt độ giữ nguyên ở $100^\\circ\\text{C}$.' }
    ],
    equations: [
      { label: 'Quá trình nóng chảy và sôi', tex: '\\text{H}_2\\text{O}_{(r)} \\xrightarrow{\\text{nóng chảy, } 0^\\circ\\text{C}} \\text{H}_2\\text{O}_{(l)} \\xrightarrow{\\text{sôi, } 100^\\circ\\text{C}} \\text{H}_2\\text{O}_{(k)}' }
    ],
    legend: [
      { id: 'ice', swatch: '#bae6fd', formulaTex: '\\text{H}_2\\text{O}_{(r)}', note: 'Nước đá thể rắn, nổi trên mặt nước lỏng.' },
      { id: 'liq', swatch: '#38bdf8', formulaTex: '\\text{H}_2\\text{O}_{(l)}', note: 'Nước lỏng trong suốt.' },
      { id: 'vap', swatch: '#e2e8f0', formulaTex: '\\text{H}_2\\text{O}_{(k)}', note: 'Hơi nước bay lên mạnh khi sôi ở 100 °C.' }
    ],
    controls: [
      { type: 'toggle', key: 'flameOn', label: 'Ngọn lửa đèn cồn', onLabel: 'Đang đốt', offLabel: 'Đã tắt', defaultValue: true },
      { type: 'slider', key: 'heatPower', label: 'Cường độ nhiệt', unit: '%', min: 30, max: 100, step: 10, defaultValue: 70 }
    ],
    storyboard: [
      { timeRange: '0:00 – 0:25', title: 'Trạng thái rắn ban đầu ở 0 °C', narration: 'Cốc thủy tinh chứa các viên nước đá ở $0^\\circ\\text{C}$, nhiệt kế nhúng vào cốc chỉ $0^\\circ\\text{C}$.', stepId: 'a', visualCue: 'Các khối băng trong mờ nằm trong cốc.' },
      { timeRange: '0:25 – 0:55', title: 'Đun nóng làm tan băng', narration: 'Châm lửa đèn cồn dưới lưới tản nhiệt; nước đá tan dần thành nước lỏng và nóng lên.', stepId: 'b', visualCue: 'Ngọn lửa xanh-vàng hắt sáng lên đáy cốc.' },
      { timeRange: '0:55 – 1:30', title: 'Sôi và hóa hơi ở 100 °C', narration: 'Khi đạt $100^\\circ\\text{C}$, nước sôi sùng sục, bọt khí nổi liên tục và luồng hơi nước bốc lên.', stepId: 'c', visualCue: 'Bọt khí và làn hơi trắng bay lên khỏi miệng cốc.' }
    ],
    defaultReportTable: {
      columns: [
        { key: 'step', label: 'Giai đoạn', editable: false },
        { key: 'temp', label: 'Nhiệt độ (°C)', editable: true },
        { key: 'state', label: 'Thể của nước', editable: true }
      ],
      rows: [
        { id: 'r1', cells: { step: 'Lúc đầu', temp: '', state: '' } },
        { id: 'r2', cells: { step: 'Sau khi tan đá', temp: '', state: '' } },
        { id: 'r3', cells: { step: 'Khi sôi mạnh', temp: '', state: '' } }
      ]
    },
    defaultCalculations: [
      { id: 'c1', label: 'Độ tăng nhiệt độ từ lúc đá vừa tan (5 °C) đến lúc sôi (100 °C)', formulaHint: 'Δt = t₂ - t₁', unit: '°C' }
    ]
  }),

  'khtn7-hoa-nguyen-tu-bohr': withMeta('khtn7-hoa-nguyen-tu-bohr', {
    shortParagraph:
      'Khám phá cấu tạo nguyên tử 3D theo mô hình Rutherford–Bohr của các nguyên tố tiêu biểu từ Hydrogen ($Z = 1$) đến Chlorine ($Z = 17$). Quan sát hạt nhân mang điện tích dương ở tâm và các electron quay trên lớp vỏ $K, L, M$.',
    conclusionParagraph:
      'Nguyên tử trung hòa về điện có số proton bằng số electron ($Z = p = e$). Các electron sắp xếp thành từng lớp theo thứ tự từ trong ra ngoài (lớp 1 tối đa 2e, lớp 2 tối đa 8e).',
    equipment: [
      'Mô hình 3D hạt nhân (Proton + Neutron)',
      'Các quỹ đạo lớp vỏ electron K, L, M',
      'Bảng chọn nguyên tố hóa học (H, He, Li, C, N, O, Na, Cl)'
    ],
    readings: [
      { id: 'a', shortLabel: 'Bước a', label: 'a) Carbon ($Z = 6$)', valueLabel: '2e / 4e', stateLabel: '2 lớp vỏ · 4e lớp ngoài cùng', caption: 'Hạt nhân có $6p, 6n$; lớp K có 2e, lớp L có 4e.' },
      { id: 'b', shortLabel: 'Bước b', label: 'b) Oxygen ($Z = 8$)', valueLabel: '2e / 6e', stateLabel: '2 lớp vỏ · 6e lớp ngoài cùng', caption: 'Hạt nhân có $8p, 8n$; lớp K có 2e, lớp L có 6e.' },
      { id: 'c', shortLabel: 'Bước c', label: 'c) Sodium ($Z = 11$)', valueLabel: '2e / 8e / 1e', stateLabel: '3 lớp vỏ · 1e lớp ngoài cùng', caption: 'Lớp K (2e), lớp L bão hòa (8e), electron thứ 11 mở lớp M.' }
    ],
    equations: [
      { label: 'Trung hòa điện tích nguyên tử', tex: 'Z = \\text{số } p = \\text{số } e' },
      { label: 'Số electron tối đa các lớp đầu', tex: 'K: 2e,\\quad L: 8e,\\quad M: 8e \\text{ (20 nguyên tố đầu)}' }
    ],
    legend: [
      { id: 'p', swatch: '#ef4444', formulaTex: 'p^+', note: 'Proton mang điện tích +1 trong hạt nhân.' },
      { id: 'n', swatch: '#94a3b8', formulaTex: 'n^0', note: 'Neutron không mang điện trong hạt nhân.' },
      { id: 'e', swatch: '#38bdf8', formulaTex: 'e^-', note: 'Electron mang điện tích −1 chuyển động trên lớp vỏ.' }
    ],
    controls: [
      {
        type: 'select',
        key: 'element',
        label: 'Chọn nguyên tố',
        options: [
          { value: 'H', label: 'Hydrogen (H · Z=1)' },
          { value: 'He', label: 'Helium (He · Z=2)' },
          { value: 'Li', label: 'Lithium (Li · Z=3)' },
          { value: 'C', label: 'Carbon (C · Z=6)' },
          { value: 'N', label: 'Nitrogen (N · Z=7)' },
          { value: 'O', label: 'Oxygen (O · Z=8)' },
          { value: 'Na', label: 'Sodium (Na · Z=11)' },
          { value: 'Cl', label: 'Chlorine (Cl · Z=17)' }
        ],
        defaultValue: 'O'
      },
      { type: 'slider', key: 'orbitSpeed', label: 'Tốc độ quay electron', unit: '×', min: 0.2, max: 2.5, step: 0.1, defaultValue: 1 }
    ],
    storyboard: [
      { timeRange: '0:00 – 0:30', title: 'Cấu tạo nguyên tử Carbon (Z = 6)', narration: 'Hạt nhân Carbon gồm 6 proton đỏ và 6 neutron xám, bao quanh bởi 2 lớp vỏ electron (2, 4).', stepId: 'a', visualCue: '6 electron quay đều trên 2 quỹ đạo đồng tâm.' },
      { timeRange: '0:30 – 1:00', title: 'Nguyên tử Oxygen (Z = 8)', narration: 'Tăng lên 8 proton và 8 electron: lớp trong cùng 2e, lớp ngoài cùng 6e.', stepId: 'b', visualCue: 'Lớp vỏ L nổi bật 6 hạt cầu xanh phát sáng.' },
      { timeRange: '1:00 – 1:35', title: 'Mở lớp vỏ thứ ba ở Sodium (Z = 11)', narration: 'Khi lớp L đủ 8e, electron thứ 11 của Sodium chuyển ra lớp M ngoài cùng (2, 8, 1).', stepId: 'c', visualCue: '3 vòng quỹ đạo 3D xoay đa chiều.' }
    ],
    defaultReportTable: {
      columns: [
        { key: 'el', label: 'Nguyên tố', editable: false },
        { key: 'z', label: 'Điện tích hạt nhân (+Z)', editable: true },
        { key: 'shells', label: 'Số lớp electron', editable: true },
        { key: 'outer', label: 'Số e lớp ngoài cùng', editable: true }
      ],
      rows: [
        { id: 'r1', cells: { el: 'Carbon (C)', z: '', shells: '', outer: '' } },
        { id: 'r2', cells: { el: 'Oxygen (O)', z: '', shells: '', outer: '' } },
        { id: 'r3', cells: { el: 'Sodium (Na)', z: '', shells: '', outer: '' } }
      ]
    },
    defaultCalculations: [
      { id: 'c1', label: 'Tính tổng số hạt p, n, e của nguyên tử Oxygen (8p, 8n)', formulaHint: 'Tổng = p + n + e', unit: 'hạt' }
    ]
  }),

  'khtn8-hoa-bao-toan-khoi-luong': withMeta('khtn8-hoa-bao-toan-khoi-luong', {
    shortParagraph:
      'Đặt đồng thời hai cốc chứa dung dịch $\\text{BaCl}_2$ và $\\text{Na}_2\\text{SO}_4$ lên đĩa cân điện tử. Ghi số chỉ cân ban đầu, sau đó đổ dung dịch từ cốc 1 sang cốc 2 rồi đặt cả hai cốc lại lên đĩa cân để so sánh khối lượng.',
    conclusionParagraph:
      'Trong một phản ứng hóa học, tổng khối lượng của các chất sản phẩm bằng tổng khối lượng của các chất tham gia phản ứng: $m_{\\text{BaCl}_2} + m_{\\text{Na}_2\\text{SO}_4} = m_{\\text{BaSO}_4} + m_{\\text{NaCl}}$.',
    equipment: [
      'Cân điện tử độ chia $0,1\\text{ g}$',
      'Cốc 1 chứa $50\\text{ mL}$ dung dịch $\\text{BaCl}_2$ không màu',
      'Cốc 2 chứa $50\\text{ mL}$ dung dịch $\\text{Na}_2\\text{SO}_4$ không màu'
    ],
    readings: [
      { id: 'a', shortLabel: 'Bước a', label: 'a) Trước khi phản ứng', valueLabel: '185,4 g', stateLabel: 'Hai dung dịch trong suốt', caption: 'Cả hai cốc đặt trên đĩa cân điện tử, tổng khối lượng là $185,4\\text{ g}$.' },
      { id: 'b', shortLabel: 'Bước b', label: 'b) Đang rót trộn hai dung dịch', valueLabel: '185,4 g', stateLabel: 'Xuất hiện kết tủa trắng đục', caption: 'Ngay khi trộn, phản ứng sinh kết tủa trắng $\\text{BaSO}_4$ lơ lửng trong cốc.' },
      { id: 'c', shortLabel: 'Bước c', label: 'c) Sau phản ứng kết tủa lắng', valueLabel: '185,4 g', stateLabel: 'BaSO₄ lắng đáy · m không đổi', caption: 'Đặt lại cốc rỗng lên đĩa cân: màn hình vẫn chỉ chính xác $185,4\\text{ g}$.' }
    ],
    equations: [
      { label: 'Phương trình hóa học', tex: '\\text{BaCl}_2\\,(dd) + \\text{Na}_2\\text{SO}_4\\,(dd) \\longrightarrow \\text{BaSO}_4\\downarrow_{(r)} + 2\\text{NaCl}\\,(dd)' },
      { label: 'Định luật bảo toàn khối lượng', tex: 'm_{\\text{trước}} = m_{\\text{sau}} = 185,4\\text{ g}' }
    ],
    legend: [
      { id: 'bacl2', swatch: '#e0f2fe', formulaTex: '\\text{BaCl}_2\\,(dd)', note: 'Dung dịch không màu, trong suốt.' },
      { id: 'baso4', swatch: '#f8fafc', formulaTex: '\\text{BaSO}_4\\downarrow', note: 'Kết tủa rắn màu trắng không tan, lắng xuống đáy cốc.' }
    ],
    controls: [
      { type: 'slider', key: 'pourProgress', label: 'Tiến độ rót & phản ứng', unit: '%', min: 0, max: 100, step: 2, defaultValue: 0 }
    ],
    storyboard: [
      { timeRange: '0:00 – 0:30', title: 'Cân tổng khối lượng trước phản ứng', narration: 'Đặt hai cốc chứa $\\text{BaCl}_2$ và $\\text{Na}_2\\text{SO}_4$ lên cân điện tử, đọc $m_1 = 185,4\\text{ g}$.', stepId: 'a', visualCue: 'Hai cốc dung dịch trong suốt trên đĩa cân.' },
      { timeRange: '0:30 – 1:05', title: 'Rót dung dịch và tạo kết tủa trắng', narration: 'Nghiêng cốc 1 rót vào cốc 2; dung dịch lập tức vẩn đục trắng do tạo thành barium sulfate $\\text{BaSO}_4$.', stepId: 'b', visualCue: 'Hạt kết tủa trắng dày đặc xuất hiện trong cốc 2.' },
      { timeRange: '1:05 – 1:40', title: 'So sánh khối lượng sau phản ứng', narration: 'Đặt lại cốc 1 lên cân, kết tủa trắng lắng xuống đáy, màn hình cân vẫn giữ nguyên $185,4\\text{ g}$.', stepId: 'c', visualCue: 'Lớp bột trắng dưới đáy cốc, số cân không đổi.' }
    ],
    defaultReportTable: {
      columns: [
        { key: 'phase', label: 'Thời điểm cân', editable: false },
        { key: 'mass', label: 'Số chỉ cân (g)', editable: true },
        { key: 'obs', label: 'Hiện tượng trong cốc', editable: true }
      ],
      rows: [
        { id: 'r1', cells: { phase: 'Trước phản ứng', mass: '', obs: '' } },
        { id: 'r2', cells: { phase: 'Sau phản ứng', mass: '', obs: '' } }
      ]
    },
    defaultCalculations: [
      { id: 'c1', label: 'Tính độ chênh lệch khối lượng Δm = m_sau - m_trước', formulaHint: 'm_sau - m_trước', unit: 'g' }
    ]
  }),

  'khtn8-hoa-thang-ph': withMeta('khtn8-hoa-thang-ph', {
    shortParagraph:
      'Giá gỗ gồm 5 ống nghiệm chứa 5 dung dịch có tính acid – trung tính – base khác nhau: $\\text{HCl}$ ($\\text{pH} = 1$), Giấm ăn ($\\text{pH} = 3$), Nước cất ($\\text{pH} = 7$), $\\text{NaHCO}_3$ ($\\text{pH} = 9$) và $\\text{NaOH}$ ($\\text{pH} = 13$). Chọn mẫu thử để nhúng que giấy chỉ thị vạn năng và so màu.',
    conclusionParagraph:
      'Thang pH từ 1 đến 14 cho biết độ acid hay base của dung dịch: $\\text{pH} < 7$ là môi trường acid (đỏ–cam–vàng), $\\text{pH} = 7$ là trung tính (xanh lục), $\\text{pH} > 7$ là môi trường base (xanh lam–tím).',
    equipment: [
      'Giá gỗ 5 ống nghiệm chịu nhiệt',
      '5 dung dịch chuẩn: HCl, Giấm ăn, Nước cất, NaHCO₃, NaOH',
      'Que giấy chỉ thị pH vạn năng & bảng so màu 1–14'
    ],
    readings: [
      { id: 'a', shortLabel: 'Bước a', label: 'a) Acid mạnh HCl', valueLabel: 'pH = 1,0', stateLabel: 'Đỏ đậm · Acid mạnh', caption: 'Giấy pH chuyển sang màu đỏ rực ngay khi nhúng vào dung dịch HCl.' },
      { id: 'b', shortLabel: 'Bước b', label: 'b) Nước cất trung tính', valueLabel: 'pH = 7,0', stateLabel: 'Xanh lục · Trung tính', caption: 'Nước cất nguyên chất giữ màu xanh lục chuẩn tại vạch $\\text{pH} = 7$.' },
      { id: 'c', shortLabel: 'Bước c', label: 'c) Base mạnh NaOH', valueLabel: 'pH = 13,0', stateLabel: 'Tím đậm · Base mạnh', caption: 'Dung dịch NaOH làm giấy chỉ thị chuyển sang màu tím sẫm đặc trưng.' }
    ],
    equations: [
      { label: 'Phân loại môi trường theo pH', tex: '\\text{Acid: } \\text{pH} < 7 \\quad|\\quad \\text{Trung tính: } \\text{pH} = 7 \\quad|\\quad \\text{Base: } \\text{pH} > 7' }
    ],
    legend: [
      { id: 'acid', swatch: '#ef4444', formulaTex: '\\text{pH } 1 - 6', note: 'Môi trường Acid (đỏ → cam → vàng).' },
      { id: 'neu', swatch: '#22c55e', formulaTex: '\\text{pH } 7', note: 'Môi trường Trung tính (xanh lá).' },
      { id: 'base', swatch: '#6366f1', formulaTex: '\\text{pH } 8 - 14', note: 'Môi trường Base / Kiềm (xanh lam → tím).' }
    ],
    controls: [
      {
        type: 'select',
        key: 'sample',
        label: 'Chọn ống nghiệm cần đo',
        options: [
          { value: 'hcl', label: '1. Dung dịch HCl (pH 1)' },
          { value: 'vinegar', label: '2. Giấm ăn CH₃COOH (pH 3)' },
          { value: 'water', label: '3. Nước cất H₂O (pH 7)' },
          { value: 'soda', label: '4. Baking soda NaHCO₃ (pH 9)' },
          { value: 'naoh', label: '5. Dung dịch NaOH (pH 13)' }
        ],
        defaultValue: 'hcl'
      },
      { type: 'toggle', key: 'dipStrip', label: 'Nhúng giấy chỉ thị pH', onLabel: 'Đang nhúng', offLabel: 'Nâng lên', defaultValue: true }
    ],
    storyboard: [
      { timeRange: '0:00 – 0:25', title: 'Thử môi trường Acid mạnh (HCl)', narration: 'Nhúng que giấy chỉ thị vào ống 1 chứa HCl: đầu giấy lập tức hóa đỏ đậm tương ứng $\\text{pH} = 1$.', stepId: 'a', visualCue: 'Que giấy di chuyển tới ống 1 và chuyển màu đỏ.' },
      { timeRange: '0:25 – 0:55', title: 'Kiểm chứng nước cất trung tính', narration: 'Chuyển sang ống 3 chứa nước cất: giấy pH mang màu xanh lục dịu tại đúng mốc $\\text{pH} = 7$.', stepId: 'b', visualCue: 'Đầu giấy chuyển xanh lục tại ống giữa.' },
      { timeRange: '0:55 – 1:25', title: 'Thử môi trường Base mạnh (NaOH)', narration: 'Nhúng vào ống 5 chứa NaOH: giấy chuyển màu tím đậm ứng với $\\text{pH} = 13$.', stepId: 'c', visualCue: 'Đầu giấy chuyển tím sẫm nổi bật.' }
    ],
    defaultReportTable: {
      columns: [
        { key: 'sol', label: 'Dung dịch', editable: false },
        { key: 'color', label: 'Màu giấy chỉ thị', editable: true },
        { key: 'ph', label: 'Giá trị pH', editable: true },
        { key: 'env', label: 'Môi trường', editable: true }
      ],
      rows: [
        { id: 'r1', cells: { sol: 'HCl', color: '', ph: '', env: '' } },
        { id: 'r2', cells: { sol: 'Nước cất', color: '', ph: '', env: '' } },
        { id: 'r3', cells: { sol: 'NaOH', color: '', ph: '', env: '' } }
      ]
    },
    defaultCalculations: [
      { id: 'c1', label: 'Sắp xếp 5 dung dịch theo chiều tăng dần độ pH', formulaHint: 'Từ acid mạnh nhất đến base mạnh nhất', unit: '' }
    ]
  }),

  'khtn9-hoa-phan-ung-kim-loai': withMeta('khtn9-hoa-phan-ung-kim-loai', {
    shortParagraph:
      'Thả đồng thời các mẫu kim loại kích thước tương đương gồm Kẽm ($\\text{Zn}$), Sắt ($\\text{Fe}$) và Đồng ($\\text{Cu}$) vào 3 ống nghiệm chứa cùng thể tích dung dịch $\\text{HCl}$. Điều chỉnh nồng độ acid để so sánh mức độ hoạt động hóa học.',
    conclusionParagraph:
      'Kim loại đứng trước Hydrogen trong dãy hoạt động hóa học ($\\text{Zn}, \\text{Fe}$) đẩy được $\\text{H}_2$ ra khỏi dung dịch $\\text{HCl}$ (Kẽm phản ứng mạnh hơn Sắt); Đồng đứng sau $\\text{H}$ nên không phản ứng.',
    equipment: [
      'Giá gỗ 3 ống nghiệm song song',
      'Viên Kẽm (Zn), đinh Sắt (Fe), lá Đồng (Cu)',
      'Dung dịch acid HCl nồng độ $0,5\\text{ M} - 2,0\\text{ M}$'
    ],
    readings: [
      { id: 'a', shortLabel: 'Bước a', label: 'a) Chuẩn bị 3 mẫu kim loại', valueLabel: '0 mL H₂', stateLabel: 'Chưa thả vào acid', caption: '3 mảnh kim loại Zn, Fe, Cu giữ phía trên 3 ống nghiệm HCl trong suốt.' },
      { id: 'b', shortLabel: 'Bước b', label: 'b) Phản ứng trong HCl 1,0 M', valueLabel: 'Zn > Fe > Cu', stateLabel: 'Zn sủi mạnh · Fe sủi vừa · Cu im', caption: 'Bọt khí $\\text{H}_2$ thoát ra ào ạt quanh viên Zn, đều đặn quanh Fe, còn Cu không có bọt khí.' },
      { id: 'c', shortLabel: 'Bước c', label: 'c) Tăng nồng độ HCl lên 2,0 M', valueLabel: 'Tốc độ ×2', stateLabel: 'Dung dịch FeCl₂ ngả xanh nhạt', caption: 'Nồng độ acid cao làm tốc độ sủi bọt ở Zn và Fe tăng rõ rệt, ống Fe chuyển xanh nhạt.' }
    ],
    equations: [
      { label: 'Kẽm tác dụng với HCl', tex: '\\text{Zn} + 2\\text{HCl} \\longrightarrow \\text{ZnCl}_2 + \\text{H}_2\\uparrow' },
      { label: 'Sắt tác dụng với HCl', tex: '\\text{Fe} + 2\\text{HCl} \\longrightarrow \\text{FeCl}_2 + \\text{H}_2\\uparrow' },
      { label: 'Đồng đứng sau H', tex: '\\text{Cu} + \\text{HCl} \\longrightarrow \\text{Không phản ứng}' }
    ],
    legend: [
      { id: 'zn', swatch: '#cbd5e1', formulaTex: '\\text{Zn}', note: 'Phản ứng mạnh nhất, bọt khí H₂ dày đặc.' },
      { id: 'fe', swatch: '#64748b', formulaTex: '\\text{Fe} \\to \\text{Fe}^{2+}', note: 'Phản ứng trung bình, dung dịch ngả lục nhạt.' },
      { id: 'cu', swatch: '#d97706', formulaTex: '\\text{Cu}', note: 'Đứng sau H, không xuất hiện bọt khí.' }
    ],
    controls: [
      { type: 'toggle', key: 'dropped', label: 'Thả kim loại vào acid', onLabel: 'Đã thả', offLabel: 'Đang giữ trên', defaultValue: true },
      { type: 'slider', key: 'concentration', label: 'Nồng độ HCl', unit: 'M', min: 0.5, max: 2.0, step: 0.5, defaultValue: 1.0 }
    ],
    storyboard: [
      { timeRange: '0:00 – 0:30', title: 'Đặt 3 mẫu Zn, Fe, Cu trên 3 ống HCl', narration: 'Chuẩn bị 3 ống nghiệm chứa cùng thể tích dung dịch HCl và 3 mẫu kim loại Zn, Fe, Cu.', stepId: 'a', visualCue: '3 mẫu kim loại màu bạc, xám thép và đỏ đồng.' },
      { timeRange: '0:30 – 1:10', title: 'So sánh tốc độ thoát khí H₂', narration: 'Thả đồng thời vào acid 1 M: ống Zn sủi bọt mạnh nhất, ống Fe sủi vừa, ống Cu hoàn toàn đứng yên.', stepId: 'b', visualCue: 'Dòng bọt khí dâng dày đặc khác biệt giữa 3 ống.' },
      { timeRange: '1:10 – 1:45', title: 'Tăng nồng độ HCl và quan sát màu muối', narration: 'Ở nồng độ 2 M, khí thoát càng nhanh và dung dịch ống Fe chuyển dần sang màu lục nhạt của $\\text{FeCl}_2$.', stepId: 'c', visualCue: 'Màu dung dịch ống giữa đổi lục nhạt.' }
    ],
    defaultReportTable: {
      columns: [
        { key: 'metal', label: 'Kim loại', editable: false },
        { key: 'bubble', label: 'Tốc độ bọt khí H₂', editable: true },
        { key: 'color', label: 'Màu dung dịch sau PƯ', editable: true }
      ],
      rows: [
        { id: 'r1', cells: { metal: 'Kẽm (Zn)', bubble: '', color: '' } },
        { id: 'r2', cells: { metal: 'Sắt (Fe)', bubble: '', color: '' } },
        { id: 'r3', cells: { metal: 'Đồng (Cu)', bubble: '', color: '' } }
      ]
    },
    defaultCalculations: [
      { id: 'c1', label: 'Sắp xếp Zn, Fe, Cu, H theo chiều giảm dần mức độ hoạt động hóa học', formulaHint: 'Dựa vào tốc độ thoát khí H₂', unit: '' }
    ]
  }),

  // === SINH HỌC ===
  'khtn6-sinh-te-bao': withMeta('khtn6-sinh-te-bao', {
    shortParagraph:
      'Quan sát mô hình cắt lát 3D của tế bào Thực vật và tế bào Động vật. Chuyển đổi hai loại tế bào và bật làm nổi bật từng bào quan để nhận diện điểm giống và khác nhau cơ bản.',
    conclusionParagraph:
      'Cả hai loại tế bào đều có màng tế bào, tế bào chất, nhân và ti thể. Tế bào thực vật có thêm thành tế bào cứng (cellulose), lục lạp chứa diệp lục để quang hợp và không bào trung tâm lớn.',
    equipment: [
      'Mô hình 3D cắt lát tế bào thực vật & động vật',
      'Bộ lọc đánh dấu bào quan trọng tâm'
    ],
    readings: [
      { id: 'a', shortLabel: 'Bước a', label: 'a) Tế bào Thực vật', valueLabel: '6 bào quan', stateLabel: 'Có thành cellulose & lục lạp', caption: 'Hình khối lục giác bền vững nhờ thành tế bào, nổi bật không bào lớn và lục lạp xanh.' },
      { id: 'b', shortLabel: 'Bước b', label: 'b) Tế bào Động vật', valueLabel: '4 bào quan chính', stateLabel: 'Không có thành & lục lạp', caption: 'Hình cầu linh hoạt chỉ có màng sinh chất mềm, nhân cầu ở trung tâm và nhiều ti thể.' },
      { id: 'c', shortLabel: 'Bước c', label: 'c) So sánh bào quan năng lượng', valueLabel: 'Lục lạp · Ti thể', stateLabel: 'Tập trung nhân & năng lượng', caption: 'Nhân điều khiển mọi hoạt động sống; lục lạp tổng hợp chất hữu cơ, ti thể giải phóng năng lượng.' }
    ],
    equations: [
      { label: 'Các cấp độ tổ chức sống', tex: '\\text{Tế bào} \\rightarrow \\text{Mô} \\rightarrow \\text{Cơ quan} \\rightarrow \\text{Hệ cơ quan} \\rightarrow \\text{Cơ thể}' }
    ],
    legend: [
      { id: 'wall', swatch: '#15803d', formulaTex: '\\text{Thành tế bào}', note: 'Chỉ có ở thực vật, bảo vệ và giữ hình dạng cố định.' },
      { id: 'nuc', swatch: '#7c3aed', formulaTex: '\\text{Nhân tế bào}', note: 'Chứa vật chất di truyền, điều khiển hoạt động tế bào.' },
      { id: 'chl', swatch: '#22c55e', formulaTex: '\\text{Lục lạp}', note: 'Chứa sắc tố diệp lục thực hiện quang hợp.' },
      { id: 'mit', swatch: '#f97316', formulaTex: '\\text{Ti thể}', note: 'Nhà máy năng lượng hô hấp tế bào.' },
      { id: 'vac', swatch: '#38bdf8', formulaTex: '\\text{Không bào}', note: 'Túi dịch lớn ở thực vật dự trữ nước và chất tan.' }
    ],
    controls: [
      {
        type: 'select',
        key: 'cellType',
        label: 'Loại tế bào',
        options: [
          { value: 'plant', label: 'Tế bào Thực vật' },
          { value: 'animal', label: 'Tế bào Động vật' }
        ],
        defaultValue: 'plant'
      },
      {
        type: 'select',
        key: 'focusOrganelle',
        label: 'Làm nổi bật bào quan',
        options: [
          { value: 'all', label: 'Toàn bộ tế bào' },
          { value: 'nucleus', label: 'Nhân tế bào' },
          { value: 'chloroplast', label: 'Lục lạp (quang hợp)' },
          { value: 'mitochondria', label: 'Ti thể (hô hấp)' },
          { value: 'vacuole', label: 'Không bào trung tâm' }
        ],
        defaultValue: 'all'
      }
    ],
    storyboard: [
      { timeRange: '0:00 – 0:30', title: 'Cấu trúc tế bào Thực vật', narration: 'Tế bào thực vật có thành cellulose dày màu xanh đậm, không bào trung tâm lớn và các lục lạp màu xanh lá.', stepId: 'a', visualCue: 'Khối tế bào lục giác mở nắp cắt lát.' },
      { timeRange: '0:30 – 1:00', title: 'Chuyển sang tế bào Động vật', narration: 'Tế bào động vật có dạng cầu mềm mại, không có thành tế bào và không có lục lạp.', stepId: 'b', visualCue: 'Mô hình chuyển sang khối cầu bán trong suốt.' },
      { timeRange: '1:00 – 1:30', title: 'Chức năng Nhân và Ti thể', narration: 'Nhân tế bào ở trung tâm điều khiển hoạt động di truyền, trong khi các ti thể màu cam cung cấp năng lượng.', stepId: 'c', visualCue: 'Ti thể và nhân phát sáng nổi bật.' }
    ],
    defaultReportTable: {
      columns: [
        { key: 'part', label: 'Thành phần', editable: false },
        { key: 'plant', label: 'TB Thực vật (Có/Không)', editable: true },
        { key: 'animal', label: 'TB Động vật (Có/Không)', editable: true }
      ],
      rows: [
        { id: 'r1', cells: { part: 'Thành tế bào', plant: '', animal: '' } },
        { id: 'r2', cells: { part: 'Lục lạp', plant: '', animal: '' } },
        { id: 'r3', cells: { part: 'Nhân & Ti thể', plant: '', animal: '' } }
      ]
    },
    defaultCalculations: [
      { id: 'c1', label: 'Nêu vì sao thực vật có thể tự tổng hợp chất hữu cơ còn động vật thì không', formulaHint: 'Liên hệ bào quan lục lạp', unit: '' }
    ]
  }),

  'khtn7-sinh-quang-hop': withMeta('khtn7-sinh-quang-hop', {
    shortParagraph:
      'Quan sát mô hình 3D lát cắt mô lá cây xanh dưới ánh sáng Mặt Trời. Điều chỉnh cường độ ánh sáng và nồng độ $\\text{CO}_2$ để theo dõi tốc độ hấp thụ $\\text{CO}_2$, dẫn truyền $\\text{H}_2\\text{O}$ từ mạch gỗ và lượng khí $\\text{O}_2$ giải phóng qua khí khổng.',
    conclusionParagraph:
      'Quang hợp diễn ra ở lục lạp của lá cây dưới tác dụng của ánh sáng: sử dụng nước và khí carbon dioxide để tổng hợp chất hữu cơ (glucose) đồng thời giải phóng khí oxygen.',
    equipment: [
      'Mô hình 3D lát cắt phiến lá xanh (biểu bì, mô giậu, khí khổng, gân lá)',
      'Đèn giả lập cường độ ánh sáng Mặt Trời (0 – 100%)',
      'Cảm biến tốc độ giải phóng khí O₂'
    ],
    readings: [
      { id: 'a', shortLabel: 'Bước a', label: 'a) Trong bóng tối (Ánh sáng 0%)', valueLabel: '0% quang hợp', stateLabel: 'Khí khổng khép · Ngừng quang hợp', caption: 'Không có ánh sáng, lục lạp ngừng quang hợp và không giải phóng khí $\\text{O}_2$.' },
      { id: 'b', shortLabel: 'Bước b', label: 'b) Ánh sáng vừa (60%)', valueLabel: '58% hiệu suất', stateLabel: 'Khí khổng mở vừa · Hấp thụ CO₂', caption: 'Dòng hạt $\\text{CO}_2$ đi vào qua khí khổng, $\\text{O}_2$ thoát ra đều đặn.' },
      { id: 'c', shortLabel: 'Bước c', label: 'c) Nắng tốt & đủ CO₂ (100%)', valueLabel: '96% hiệu suất', stateLabel: 'Quang hợp mạnh · Giải phóng nhiều O₂', caption: 'Lục lạp hoạt động tối đa, sản sinh glucose và giải phóng mạnh luồng khí $\\text{O}_2$.' }
    ],
    equations: [
      { label: 'Phương trình tổng quát quang hợp', tex: '6\\text{CO}_2 + 6\\text{H}_2\\text{O} \\xrightarrow{\\text{Ánh sáng, Diệp lục}} \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2\\uparrow' }
    ],
    legend: [
      { id: 'sun', swatch: '#facc15', formulaTex: '\\text{Ánh sáng}', note: 'Cung cấp năng lượng kích hoạt diệp lục.' },
      { id: 'co2', swatch: '#94a3b8', formulaTex: '\\text{CO}_2', note: 'Đi vào lá qua khí khổng ở mặt dưới.' },
      { id: 'h2o', swatch: '#38bdf8', formulaTex: '\\text{H}_2\\text{O}', note: 'Vận chuyển từ rễ lên qua mạch gỗ.' },
      { id: 'o2', swatch: '#34d399', formulaTex: '\\text{O}_2', note: 'Khí oxygen giải phóng ra môi trường.' }
    ],
    controls: [
      { type: 'slider', key: 'lightPct', label: 'Cường độ ánh sáng', unit: '%', min: 0, max: 100, step: 5, defaultValue: 75 },
      { type: 'slider', key: 'co2Pct', label: 'Nồng độ CO₂', unit: '%', min: 10, max: 100, step: 5, defaultValue: 70 }
    ],
    storyboard: [
      { timeRange: '0:00 – 0:30', title: 'Không có ánh sáng', narration: 'Khi tắt nguồn sáng (0%), khí khổng khép hẹp lại và quá trình quang hợp dừng hoàn toàn.', stepId: 'a', visualCue: 'Lá sẫm màu, không có dòng bọt O₂.' },
      { timeRange: '0:30 – 1:00', title: 'Chiếu sáng 60%', narration: 'Ánh sáng chiếu xuống lục lạp làm mở khí khổng, hút $\\text{CO}_2$ và giải phóng khí $\\text{O}_2$.', stepId: 'b', visualCue: 'Tia nắng vàng chiếu xuống phiến lá, bọt xanh O₂ bay lên.' },
      { timeRange: '1:00 – 1:35', title: 'Tối ưu ánh sáng & CO₂', narration: 'Ở ánh sáng 100% và đủ $\\text{CO}_2$, tốc độ tổng hợp chất hữu cơ và lượng $\\text{O}_2$ đạt cực đại.', stepId: 'c', visualCue: 'Dòng hạt năng lượng và O₂ dày đặc.' }
    ],
    defaultReportTable: {
      columns: [
        { key: 'cond', label: 'Điều kiện ánh sáng', editable: false },
        { key: 'stoma', label: 'Trạng thái khí khổng', editable: true },
        { key: 'rate', label: 'Hiệu suất quang hợp (%)', editable: true }
      ],
      rows: [
        { id: 'r1', cells: { cond: '0% (Tối)', stoma: '', rate: '' } },
        { id: 'r2', cells: { cond: '60% (Vừa)', stoma: '', rate: '' } },
        { id: 'r3', cells: { cond: '100% (Mạnh)', stoma: '', rate: '' } }
      ]
    },
    defaultCalculations: [
      { id: 'c1', label: 'Viết nguyên liệu đầu vào và sản phẩm đầu ra của quang hợp', formulaHint: 'CO₂ + H₂O → Glucose + O₂', unit: '' }
    ]
  }),

  'khtn8-sinh-tuan-hoan': withMeta('khtn8-sinh-tuan-hoan', {
    shortParagraph:
      'Khám phá mô hình 3D quả tim 4 ngăn (2 tâm nhĩ, 2 tâm thất) kết nối trực tiếp với vòng tuần hoàn nhỏ (đi qua phổi) và vòng tuần hoàn lớn (đi nuôi các cơ quan). Điều chỉnh nhịp tim để quan sát tốc độ bơm máu.',
    conclusionParagraph:
      'Tim hoạt động như một máy bơm đẩy máu đi liên tục qua hai vòng tuần hoàn kín: vòng tuần hoàn nhỏ trao đổi khí tại phổi (đỏ thẫm → đỏ tươi) và vòng tuần hoàn lớn đưa $\\text{O}_2$ cùng chất dinh dưỡng tới mọi tế bào.',
    equipment: [
      'Mô hình tim 4 ngăn co bóp nhịp nhàng',
      'Vòng mạch phổi (tuần hoàn nhỏ) và vòng mạch cơ thể (tuần hoàn lớn)',
      'Các tế bào hồng cầu 3D đổi màu theo hàm lượng O₂'
    ],
    readings: [
      { id: 'a', shortLabel: 'Bước a', label: 'a) Trạng thái nghỉ ngơi', valueLabel: '72 nhịp/phút', stateLabel: 'Lưu lượng ~5,0 L/phút', caption: 'Tim co bóp đều đặn 72 lần mỗi phút, đủ cung cấp oxy cho trạng thái nghỉ.' },
      { id: 'b', shortLabel: 'Bước b', label: 'b) Đi bộ / Hoạt động nhẹ', valueLabel: '100 nhịp/phút', stateLabel: 'Lưu lượng ~7,0 L/phút', caption: 'Nhịp tim tăng lên 100 nhịp/phút để tăng lượng máu giàu $\\text{O}_2$ tới cơ.' },
      { id: 'c', shortLabel: 'Bước c', label: 'c) Chạy bộ / Vận động mạnh', valueLabel: '135 nhịp/phút', stateLabel: 'Lưu lượng ~9,5 L/phút', caption: 'Cơ bắp cần nhiều năng lượng nên tim bơm nhanh, dòng hồng cầu lưu thông mạnh mẽ.' }
    ],
    equations: [
      { label: 'Lưu lượng tim (ước tính với 70 mL/nhát bóp)', tex: 'Q = \\text{Nhịp tim} \\times 0,07\\text{ L}' }
    ],
    legend: [
      { id: 'art', swatch: '#ef4444', formulaTex: '\\text{Máu giàu O}_2', note: 'Màu đỏ tươi, chảy từ phổi → nửa tim trái → cơ quan.' },
      { id: 'vein', swatch: '#2563eb', formulaTex: '\\text{Máu giàu CO}_2', note: 'Màu đỏ thẫm (biểu thị xanh lam), chảy từ cơ quan → nửa tim phải → phổi.' }
    ],
    controls: [
      { type: 'slider', key: 'bpm', label: 'Nhịp tim', unit: 'nhịp/phút', min: 55, max: 145, step: 5, defaultValue: 75 },
      {
        type: 'select',
        key: 'circuitFocus',
        label: 'Quan sát vòng tuần hoàn',
        options: [
          { value: 'both', label: 'Cả hai vòng tuần hoàn' },
          { value: 'pulmonary', label: 'Vòng tuần hoàn nhỏ (Phổi)' },
          { value: 'systemic', label: 'Vòng tuần hoàn lớn (Cơ thể)' }
        ],
        defaultValue: 'both'
      }
    ],
    storyboard: [
      { timeRange: '0:00 – 0:35', title: 'Tim đập ở trạng thái nghỉ (72 nhịp/phút)', narration: 'Nửa tim phải bơm máu giàu $\\text{CO}_2$ lên phổi; nửa tim trái bơm máu đỏ tươi giàu $\\text{O}_2$ đi nuôi cơ thể.', stepId: 'a', visualCue: 'Hồng cầu xanh lên phổi đổi sang đỏ tươi.' },
      { timeRange: '0:35 – 1:10', title: 'Hoạt động thể chất nhẹ', narration: 'Khi vận động, nhịp tim tăng lên 100 nhịp/phút giúp tuần hoàn oxy nhanh hơn.', stepId: 'b', visualCue: 'Nhịp co bóp tim nhanh rõ rệt.' },
      { timeRange: '1:10 – 1:45', title: 'Vận động cường độ cao', narration: 'Ở 135 nhịp/phút, lưu lượng máu đạt gần $9,5\\text{ L/phút}$ đáp ứng nhu cầu hô hấp của hệ cơ.', stepId: 'c', visualCue: 'Dòng hồng cầu di chuyển tốc độ cao trong cả hai vòng.' }
    ],
    defaultReportTable: {
      columns: [
        { key: 'mode', label: 'Trạng thái cơ thể', editable: false },
        { key: 'bpm', label: 'Nhịp tim (nhịp/phút)', editable: true },
        { key: 'flow', label: 'Lưu lượng tim (L/phút)', editable: true }
      ],
      rows: [
        { id: 'r1', cells: { mode: 'Nghỉ ngơi', bpm: '72', flow: '' } },
        { id: 'r2', cells: { mode: 'Đi bộ', bpm: '100', flow: '' } },
        { id: 'r3', cells: { mode: 'Chạy bộ', bpm: '135', flow: '' } }
      ]
    },
    defaultCalculations: [
      { id: 'c1', label: 'Tính lượng máu tim bơm trong 1 phút khi nhịp tim là 75 nhịp/phút (70 mL/nhịp)', formulaHint: '75 × 0,07', unit: 'L/phút' }
    ]
  }),

  'khtn8-sinh-ho-hap': withMeta('khtn8-sinh-ho-hap', {
    shortParagraph:
      'Mô phỏng 3D khí quản, phế quản, hai lá phổi và cơ hoành phía dưới lồng ngực. Quan sát mối liên hệ giữa cử động hạ xuống – nâng lên của cơ hoành với sự giãn nở phổi và dòng khí $\\text{O}_2 / \\text{CO}_2$.',
    conclusionParagraph:
      'Khi hít vào, cơ hoành co hạ xuống làm thể tích lồng ngực tăng, áp suất trong phổi giảm thấp hơn bên ngoài nên không khí tràn vào phổi. Khi thở ra, cơ hoành dãn nâng lên đẩy không khí giàu $\\text{CO}_2$ ra ngoài.',
    equipment: [
      'Mô hình 3D khí quản sụn chữ C và hai lá phổi',
      'Cơ hoành đàn hồi mô phỏng co – dãn',
      'Luồng hạt khí O₂ (vào) và CO₂ (ra)'
    ],
    readings: [
      { id: 'a', shortLabel: 'Bước a', label: 'a) Thở bình thường', valueLabel: '16 lần/phút', stateLabel: 'Hô hấp êm · 500 mL/nhịp', caption: 'Cơ hoành nâng hạ nhịp nhàng 16 chu kì mỗi phút, thông khí ~8 L/phút.' },
      { id: 'b', shortLabel: 'Bước b', label: 'b) Hít sâu giữ căng phổi', valueLabel: '12 lần/phút', stateLabel: 'Hít sâu · Thể tích phổi lớn', caption: 'Cơ hoành hạ sâu tối đa, hai lá phổi nở rộng nạp nhiều không khí giàu oxy.' },
      { id: 'c', shortLabel: 'Bước c', label: 'c) Thở nhanh khi vận động', valueLabel: '30 lần/phút', stateLabel: 'Thông khí mạnh · ~18 L/phút', caption: 'Tần số hô hấp tăng cao giúp thải nhanh khí $\\text{CO}_2$ và bổ sung $\\text{O}_2$.' }
    ],
    equations: [
      { label: 'Cơ chế thông khí phổi', tex: '\\text{Cơ hoành hạ} \\Rightarrow V_{\\text{lồng ngực}}\\uparrow \\Rightarrow P_{\\text{phổi}}\\downarrow \\Rightarrow \\text{Hít vào}' }
    ],
    legend: [
      { id: 'o2', swatch: '#38bdf8', formulaTex: '\\text{O}_2 \\text{ (Hít vào)}', note: 'Không khí giàu oxygen đi xuống phế nang.' },
      { id: 'co2', swatch: '#fb923c', formulaTex: '\\text{CO}_2 \\text{ (Thở ra)}', note: 'Khí carbon dioxide được đẩy ra khỏi phổi.' }
    ],
    controls: [
      { type: 'slider', key: 'breathRate', label: 'Nhịp thở', unit: 'lần/phút', min: 10, max: 34, step: 2, defaultValue: 16 },
      { type: 'slider', key: 'depth', label: 'Độ sâu nhịp thở', unit: '%', min: 40, max: 100, step: 10, defaultValue: 70 }
    ],
    storyboard: [
      { timeRange: '0:00 – 0:30', title: 'Nhịp thở bình thường 16 lần/phút', narration: 'Khi cơ hoành hạ xuống, hai lá phổi giãn nở kéo dòng khí $\\text{O}_2$ đi qua khí quản vào trong.', stepId: 'a', visualCue: 'Vòm cơ hoành xanh hạ xuống đồng bộ phổi nở to.' },
      { timeRange: '0:30 – 1:00', title: 'Hít thở sâu tăng dung tích', narration: 'Hít thở sâu giúp tăng thể tích khí lưu thông, trao đổi khí hiệu quả hơn ở phế nang.', stepId: 'b', visualCue: 'Phổi phồng tối đa, luồng khí xanh tràn sâu.' },
      { timeRange: '1:00 – 1:30', title: 'Vận động mạnh', narration: 'Khi chạy nhảy, nhịp thở tăng lên 30 lần/phút để cung cấp đủ oxy cho tế bào.', stepId: 'c', visualCue: 'Chu kì hít vào – thở ra diễn ra dồn dập.' }
    ],
    defaultReportTable: {
      columns: [
        { key: 'phase', label: 'Pha hô hấp', editable: false },
        { key: 'diaph', label: 'Cơ hoành', editable: true },
        { key: 'vol', label: 'Thể tích lồng ngực', editable: true },
        { key: 'air', label: 'Chiều di chuyển không khí', editable: true }
      ],
      rows: [
        { id: 'r1', cells: { phase: 'Hít vào', diaph: '', vol: '', air: '' } },
        { id: 'r2', cells: { phase: 'Thở ra', diaph: '', vol: '', air: '' } }
      ]
    },
    defaultCalculations: [
      { id: 'c1', label: 'Tính lượng khí lưu thông trong 1 phút ở nhịp 16 lần/phút (500 mL/lần)', formulaHint: '16 × 0,5 L', unit: 'L/phút' }
    ]
  }),

  'khtn9-sinh-dna': withMeta('khtn9-sinh-dna', {
    shortParagraph:
      'Khám phá cấu trúc không gian xoắn kép đều đặn của phân tử DNA gồm hai mạch polynucleotide song song ngược chiều liên kết theo nguyên tắc bổ sung $A - T$ và $G - C$. Kéo thanh tách mạch để xem quá trình nhân đôi bán bảo toàn.',
    conclusionParagraph:
      'DNA có cấu trúc xoắn kép với các cặp nucleotide liên kết bổ sung ($A = T$, $G = C$). Khi nhân đôi, hai mạch đơn tách nhau làm khuôn tổng hợp hai phân tử DNA con giống hệt nhau và giống DNA mẹ.',
    equipment: [
      'Mô hình 3D chuỗi xoắn kép DNA 16 cặp base',
      'Thanh điều khiển mức độ tháo xoắn & nhân đôi bán bảo toàn'
    ],
    readings: [
      { id: 'a', shortLabel: 'Bước a', label: 'a) Chuỗi xoắn kép bền vững', valueLabel: '16 cặp Nu', stateLabel: 'Xoắn kép nguyên vẹn', caption: 'Hai mạch đường–phosphate xoắn đều quanh trục, các cặp $A-T, G-C$ liên kết hydro.' },
      { id: 'b', shortLabel: 'Bước b', label: 'b) Tháo xoắn tách hai mạch đơn', valueLabel: '50% tách mạch', stateLabel: 'Chạc chữ Y đang nhân đôi', caption: 'Liên kết hydro giữa hai mạch bị cắt đứt từng đoạn tạo chạc chữ Y.' },
      { id: 'c', shortLabel: 'Bước c', label: 'c) Hoàn tất 2 phân tử DNA con', valueLabel: '2 × DNA con', stateLabel: 'Nhân đôi bán bảo toàn', caption: 'Mỗi DNA con giữ lại 1 mạch gốc ban đầu và 1 mạch mới tổng hợp theo nguyên tắc bổ sung.' }
    ],
    equations: [
      { label: 'Nguyên tắc bổ sung (Chargaff)', tex: 'A = T, \\quad G = C, \\quad N = 2A + 2G' },
      { label: 'Chiều dài đoạn DNA', tex: 'L = \\frac{N}{2} \\times 3,4\\text{ \\AA}' }
    ],
    legend: [
      { id: 'a', swatch: '#ef4444', formulaTex: 'A \\text{ (Adenine)}', note: 'Luôn liên kết bổ sung với T (2 liên kết H).' },
      { id: 't', swatch: '#f59e0b', formulaTex: 'T \\text{ (Thymine)}', note: 'Luôn liên kết bổ sung với A.' },
      { id: 'g', swatch: '#10b981', formulaTex: 'G \\text{ (Guanine)}', note: 'Luôn liên kết bổ sung với C (3 liên kết H).' },
      { id: 'c', swatch: '#3b82f6', formulaTex: 'C \\text{ (Cytosine)}', note: 'Luôn liên kết bổ sung với G.' }
    ],
    controls: [
      { type: 'slider', key: 'unzip', label: 'Tiến độ tháo xoắn & nhân đôi', unit: '%', min: 0, max: 100, step: 2, defaultValue: 0 },
      { type: 'slider', key: 'spinSpeed', label: 'Tốc độ xoay mô hình', unit: '×', min: 0, max: 2, step: 0.2, defaultValue: 0.8 }
    ],
    storyboard: [
      { timeRange: '0:00 – 0:35', title: 'Cấu trúc xoắn kép DNA', narration: 'Phân tử DNA gồm hai mạch xoắn đều quanh trục tưởng tượng, nối nhau qua các bậc thang base $A-T$ và $G-C$.', stepId: 'a', visualCue: 'Chuỗi xoắn kép xoay 3D sắc nét với 4 màu base.' },
      { timeRange: '0:35 – 1:15', title: 'Tháo xoắn tạo chạc chữ Y', narration: 'Khi nhân đôi, enzyme cắt đứt liên kết hydro làm hai mạch đơn tách dần ra từ một đầu.', stepId: 'b', visualCue: 'Nửa dưới chuỗi tách thành hai nhánh chữ Y.' },
      { timeRange: '1:15 – 1:50', title: 'Tổng hợp mạch mới bán bảo toàn', narration: 'Các nucleotide tự do lắp ghép bổ sung $A-T, G-C$ tạo thành hai phân tử DNA con giống hệt nhau.', stepId: 'c', visualCue: 'Hai chuỗi DNA con hoàn chỉnh song song nhau.' }
    ],
    defaultReportTable: {
      columns: [
        { key: 'strand', label: 'Mạch khuôn DNA gốc', editable: false },
        { key: 'comp', label: 'Mạch bổ sung mới tổng hợp', editable: true }
      ],
      rows: [
        { id: 'r1', cells: { strand: '- A - T - G - C - A - G -', comp: '' } },
        { id: 'r2', cells: { strand: '- C - G - T - A - T - C -', comp: '' } }
      ]
    },
    defaultCalculations: [
      { id: 'c1', label: 'Một đoạn DNA dài 16 cặp nucleotide (N = 32), có A = 9. Tính số G.', formulaHint: 'G = N/2 - A', unit: 'Nu' }
    ]
  }),

  'khtn9-sinh-quan-the-rung-mua': withMeta('khtn9-sinh-quan-the-rung-mua', {
    shortParagraph:
      'Mô hình cắt lớp 3D ô tiêu chuẩn $S = 1\\text{ ha}$ của hệ sinh thái rừng mưa nhiệt đới gồm 4 tầng thực vật (vượt tán, tán rừng, dưới tán, thảm tươi) và quần thể Hươu rừng trên cạn. Quan sát sự biến đổi mật độ $D = N/S$, 3 kiểu phân bố không gian (theo nhóm, đồng đều, ngẫu nhiên), cấu trúc 3 nhóm tuổi và sự tự điều chỉnh khi vượt sức chứa môi trường $K$.',
    conclusionParagraph:
      'Quần thể sinh vật là tập hợp các cá thể cùng loài sống trong một sinh cảnh xác định, có khả năng sinh sản tạo thế hệ mới. Các đặc trưng cơ bản gồm kích thước, mật độ ($D = N/S$), tỉ lệ giới tính, thành phần nhóm tuổi và kiểu phân bố (phổ biến nhất là theo nhóm). Khi mật độ vượt quá sức chứa $K$ của rừng mưa nhiệt đới, cạnh tranh cùng loài tăng mạnh giúp tự điều chỉnh số lượng về trạng thái cân bằng sinh thái.',
    equipment: [
      'Ô tiêu chuẩn 3D diện tích S = 1 ha cắt lớp địa chất rừng mưa nhiệt đới',
      '4 tầng thực vật nhiệt đới (cây chò chỉ rễ bạnh vè, tán rừng, phong lan, dương xỉ, nấm phân giải)',
      'Quần thể Hươu rừng 3 nhóm tuổi (trước sinh sản, đang sinh sản, sau sinh sản)',
      'Bộ điều chỉnh mật độ quần thể, kiểu phân bố, lượng mưa – độ ẩm và nút cắt mở tầng tán'
    ],
    readings: [
      {
        id: 'a',
        shortLabel: 'Bước a',
        label: 'a) Mật độ thấp · Phân bố ngẫu nhiên',
        valueLabel: '8 cá thể/ha',
        stateLabel: 'Tài nguyên dư dả · D < K',
        caption: 'Mật độ thấp ($D = 8 \\text{ cá thể/ha} < K = 21$), thảm cỏ tươi tốt, nguồn sống dồi dào nên ít cạnh tranh và quần thể tăng trưởng thuận lợi.'
      },
      {
        id: 'b',
        shortLabel: 'Bước b',
        label: 'b) Cân bằng sinh thái · Phân bố theo nhóm',
        valueLabel: '16 cá thể/ha',
        stateLabel: 'Ổn định · Đàn hỗ trợ nhau',
        caption: 'Phân bố theo nhóm (phổ biến nhất trong rừng mưa nhiệt đới) giúp các cá thể hỗ trợ kiếm ăn quanh nguồn nước và bảo vệ con non ở trung tâm đàn.'
      },
      {
        id: 'c',
        shortLabel: 'Bước c',
        label: 'c) Vượt sức chứa K · Cạnh tranh gay gắt',
        valueLabel: '26 cá thể/ha',
        stateLabel: 'Quá tải (D > K) · Tự điều chỉnh',
        caption: 'Mùa khô lượng mưa giảm khiến sức chứa giảm còn $K = 16$ trong khi $D = 26$: thức ăn cạn kiệt, xuất hiện vòng cạnh tranh đỏ và xu hướng phân bố đồng đều/tách đàn.'
      }
    ],
    equations: [
      { label: 'Mật độ cá thể của quần thể', tex: 'D = \\frac{N}{S} \\quad (\\text{cá thể/ha})' },
      { label: 'Điều kiện cân bằng sức chứa môi trường', tex: 'D \\le K(\\text{độ ẩm, thức ăn}) \\;\\Rightarrow\\; \\text{Ổn định sinh thái}' }
    ],
    legend: [
      { id: 'juv', swatch: '#f59e0b', formulaTex: '\\text{Trước sinh sản}', note: 'Cá thể non (~30%), kích thước nhỏ có đốm sáng, bảo đảm tăng trưởng quần thể.' },
      { id: 'adult', swatch: '#c26a2e', formulaTex: '\\text{Đang sinh sản}', note: 'Cá thể trưởng thành (~52%, có gạc), quyết định mức sinh sản của quần thể.' },
      { id: 'elder', swatch: '#78716c', formulaTex: '\\text{Sau sinh sản}', note: 'Cá thể già (~18%), không còn sinh sản nhưng tích lũy kinh nghiệm dẫn đàn.' },
      { id: 'comp', swatch: '#ef4444', formulaTex: 'D > K \\text{ (Cạnh tranh)}', note: 'Vòng cảnh báo đỏ dưới chân cá thể khi mật độ vượt sức chứa của sinh cảnh.' }
    ],
    controls: [
      { type: 'slider', key: 'density', label: 'Mật độ quần thể (N trên 1 ha)', unit: 'cá thể/ha', min: 6, max: 28, step: 2, defaultValue: 16 },
      {
        type: 'select',
        key: 'distribution',
        label: 'Kiểu phân bố cá thể',
        options: [
          { value: 'group', label: 'Theo nhóm (phổ biến nhất)' },
          { value: 'uniform', label: 'Đồng đều (cạnh tranh cao)' },
          { value: 'random', label: 'Ngẫu nhiên (môi trường đều)' }
        ],
        defaultValue: 'group'
      },
      { type: 'slider', key: 'rainfall', label: 'Lượng mưa & Độ ẩm rừng', unit: '%', min: 20, max: 100, step: 5, defaultValue: 80 },
      { type: 'toggle', key: 'showStrata', label: 'Lớp tầng tán rừng', onLabel: 'Đang hiện 4 tầng rừng', offLabel: 'Cắt mở quan sát mặt đất', defaultValue: true }
    ],
    storyboard: [
      {
        timeRange: '0:00 – 0:38',
        title: 'Sinh cảnh 4 tầng rừng mưa nhiệt đới & mật độ thấp',
        narration: 'Rừng mưa nhiệt đới có độ ẩm cao, phân hóa thành 4 tầng thực vật từ tầng vượt tán đến thảm tươi. Khi mật độ quần thể còn thấp ($8\\text{ cá thể/ha}$), nguồn thức ăn dồi dào và cá thể phân tán rộng.',
        stepId: 'a',
        visualCue: 'Thảm cỏ xanh mướt, mưa nhiệt đới nhẹ, 8 cá thể phân bố ngẫu nhiên.'
      },
      {
        timeRange: '0:38 – 1:18',
        title: 'Phân bố theo nhóm & cân bằng sinh thái',
        narration: 'Trong tự nhiên, quần thể thường phân bố theo nhóm quanh nguồn thức ăn và suối nước để hỗ trợ nhau kiếm ăn và chống kẻ thù. Ba nhóm tuổi phối hợp giúp quần thể duy trì ổn định quanh sức chứa $K$.',
        stepId: 'b',
        visualCue: '16 cá thể quy tụ thành 3 cụm đàn ổn định bên bờ suối, con non ở trung tâm.'
      },
      {
        timeRange: '1:18 – 1:55',
        title: 'Khô hạn, vượt sức chứa K & cạnh tranh cùng loài',
        narration: 'Khi lượng mưa giảm kéo sức chứa $K$ xuống $16$ trong khi mật độ tăng lên $26\\text{ cá thể/ha}$, cỏ non úa vàng, cạnh tranh thức ăn gay gắt làm quần thể giãn đều và tự điều chỉnh số lượng.',
        stepId: 'c',
        visualCue: 'Thảm cỏ thu nhỏ ngả vàng, vòng cảnh báo đỏ nhấp nháy, cá thể giãn đều.'
      }
    ],
    defaultReportTable: {
      columns: [
        { key: 'case', label: 'Trạng thái khảo sát', editable: false },
        { key: 'density', label: 'Mật độ D (cá thể/ha)', editable: true },
        { key: 'dist', label: 'Kiểu phân bố', editable: true },
        { key: 'state', label: 'So sánh D với sức chứa K & hiện tượng', editable: true }
      ],
      rows: [
        { id: 'r1', cells: { case: 'Bước a (Mật độ thấp)', density: '8', dist: '', state: '' } },
        { id: 'r2', cells: { case: 'Bước b (Cân bằng)', density: '16', dist: '', state: '' } },
        { id: 'r3', cells: { case: 'Bước c (Quá tải)', density: '26', dist: '', state: '' } }
      ]
    },
    defaultCalculations: [
      {
        id: 'c1',
        label: 'Một khu rừng mưa nhiệt đới diện tích S = 2,5 ha có tổng cộng N = 40 cá thể hươu rừng. Tính mật độ quần thể D.',
        formulaHint: 'D = N / S = 40 / 2,5',
        unit: 'cá thể/ha'
      }
    ]
  })
};

export function getExperimentDetail(id: string): ExperimentDetail {
  return EXPERIMENT_DETAILS[id] ?? EXPERIMENT_DETAILS['khtn6-ly-lo-xo'];
}
