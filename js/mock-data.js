/* 石门思雨食品有限公司 · 数字化办公平台 —— 静态演示种子数据
   与后端 backend/seed.js 保持一致；仅用于 GitHub Pages 离线演示。
   版权所有 © 2026 石门思雨食品有限公司 */
window.SIYU_DATA = {
  users: [
    { id: 1, username: 'admin', password: 'admin123', name: '系统管理员', role: 'admin', dept: '信息中心', mail: 'admin@siyufood.local', status: 'active' },
    { id: 2, username: 'zhougf', password: '123456', name: '周桂芳', role: 'manager', dept: '生产部', mail: 'zhougf@siyufood.local', status: 'active' },
    { id: 3, username: 'liuqz', password: '123456', name: '刘志强', role: 'manager', dept: '销售部', mail: 'liuqz@siyufood.local', status: 'active' },
    { id: 4, username: 'chenyl', password: '123456', name: '陈艳丽', role: 'staff', dept: '财务部', mail: 'chenyl@siyufood.local', status: 'active' }
  ],
  employees: [
    { id: 1, emp_no: 'E001', name: '陈祖元', dept: '信息中心', position: '系统管理员', phone: '13700000001', status: '在职', entry_date: '2024-03-01' },
    { id: 2, emp_no: 'E002', name: '周桂芳', dept: '生产部', position: '车间主管', phone: '13700000002', status: '在职', entry_date: '2023-06-15' },
    { id: 3, emp_no: 'E003', name: '刘志强', dept: '销售部', position: '业务经理', phone: '13700000003', status: '在职', entry_date: '2025-01-10' },
    { id: 4, emp_no: 'E004', name: '陈艳丽', dept: '财务部', position: '会计', phone: '13700000004', status: '在职', entry_date: '2025-04-20' },
    { id: 5, emp_no: 'E005', name: '杨建华', dept: '仓储部', position: '仓库主管', phone: '13700000005', status: '在职', entry_date: '2022-11-08' }
  ],
  stores: [
    { id: 1, code: 'S001', name: '思雨食品楚江街道连锁超市', manager: '王建国', phone: '13870000000', address: '湖南省常德市石门县楚江街道思雨路1号', area: 80, status: '营业中' },
    { id: 2, code: 'S002', name: '思雨食品宝峰街道连锁超市', manager: '李秀英', phone: '13870000137', address: '湖南省常德市石门县宝峰街道思雨路2号', area: 86, status: '营业中' },
    { id: 3, code: 'S003', name: '思雨食品二都街道连锁超市', manager: '张明德', phone: '13870000274', address: '湖南省常德市石门县二都街道思雨路3号', area: 92, status: '营业中' },
    { id: 4, code: 'S004', name: '思雨食品永兴街道连锁超市', manager: '刘春梅', phone: '13870000411', address: '湖南省常德市石门县永兴街道思雨路4号', area: 98, status: '营业中' },
    { id: 5, code: 'S005', name: '思雨食品蒙泉镇连锁超市', manager: '陈永强', phone: '13870000548', address: '湖南省常德市石门县蒙泉镇思雨路5号', area: 104, status: '营业中' },
    { id: 6, code: 'S006', name: '思雨食品夹山镇连锁超市', manager: '杨丽华', phone: '13870000685', address: '湖南省常德市石门县夹山镇思雨路6号', area: 110, status: '装修中' },
    { id: 7, code: 'S007', name: '思雨食品易家渡镇连锁超市', manager: '赵国庆', phone: '13870000822', address: '湖南省常德市石门县易家渡镇思雨路7号', area: 116, status: '营业中' },
    { id: 8, code: 'S008', name: '思雨食品新关镇连锁超市', manager: '黄志强', phone: '13870000959', address: '湖南省常德市石门县新关镇思雨路8号', area: 122, status: '营业中' },
    { id: 9, code: 'S009', name: '思雨食品皂市镇连锁超市', manager: '周小兰', phone: '13870001096', address: '湖南省常德市石门县皂市镇思雨路9号', area: 128, status: '营业中' },
    { id: 10, code: 'S010', name: '思雨食品白云乡连锁超市', manager: '吴海涛', phone: '13870001233', address: '湖南省常德市石门县白云乡思雨路10号', area: 134, status: '营业中' },
    { id: 11, code: 'S011', name: '思雨食品壶瓶山镇连锁超市', manager: '徐文静', phone: '13870001370', address: '湖南省常德市石门县壶瓶山镇思雨路11号', area: 140, status: '营业中' },
    { id: 12, code: 'S012', name: '思雨食品南北镇连锁超市', manager: '孙立新', phone: '13870001507', address: '湖南省常德市石门县南北镇思雨路12号', area: 146, status: '装修中' },
    { id: 13, code: 'S013', name: '思雨食品所街乡连锁超市', manager: '马俊杰', phone: '13870001644', address: '湖南省常德市石门县所街乡思雨路13号', area: 152, status: '营业中' },
    { id: 14, code: 'S014', name: '思雨食品罗坪乡连锁超市', manager: '朱桂香', phone: '13870001781', address: '湖南省常德市石门县罗坪乡思雨路14号', area: 158, status: '营业中' },
    { id: 15, code: 'S015', name: '思雨食品雁池乡连锁超市', manager: '胡永刚', phone: '13870001918', address: '湖南省常德市石门县雁池乡思雨路15号', area: 164, status: '营业中' },
    { id: 16, code: 'S016', name: '思雨食品磨市镇连锁超市', manager: '郭春燕', phone: '13870002055', address: '湖南省常德市石门县磨市镇思雨路16号', area: 170, status: '营业中' },
    { id: 17, code: 'S017', name: '思雨食品维新镇连锁超市', manager: '何志远', phone: '13870002192', address: '湖南省常德市石门县维新镇思雨路17号', area: 176, status: '装修中' },
    { id: 18, code: 'S018', name: '思雨食品子良镇连锁超市', manager: '高美丽', phone: '13870002329', address: '湖南省常德市石门县子良镇思雨路18号', area: 182, status: '营业中' },
    { id: 19, code: 'S019', name: '思雨食品三圣乡连锁超市', manager: '林国栋', phone: '13870002466', address: '湖南省常德市石门县三圣乡思雨路19号', area: 188, status: '营业中' },
    { id: 20, code: 'S020', name: '思雨食品太平镇连锁超市', manager: '罗晓芳', phone: '13870002603', address: '湖南省常德市石门县太平镇思雨路20号', area: 194, status: '营业中' }
  ],
  partners: [
    { id: 1, code: 'C001', name: '石门县惠农大卖场', type: 'customer', contact: '周经理', phone: '13800000001', address: '石门县楚江街道', balance: 12800 },
    { id: 2, code: 'C002', name: '湘北特产连锁超市', type: 'customer', contact: '李店长', phone: '13800000002', address: '石门县宝峰街道', balance: 8600 },
    { id: 3, code: 'V001', name: '常德粮油原料供应公司', type: 'supplier', contact: '王供货', phone: '13900000001', address: '常德市武陵区', balance: -5400 },
    { id: 4, code: 'V002', name: '洞庭包装印务厂', type: 'supplier', contact: '赵厂长', phone: '13900000002', address: '岳阳市', balance: -2100 }
  ],
  products: [
    { id: 1, code: 'P001', name: '石门柑橘礼盒', spec: '5kg/箱', unit: '箱', price: 88, cost: 52, stock: 320, safety: 100, category: '果业' },
    { id: 2, code: 'P002', name: '思雨手工麻花', spec: '400g/袋', unit: '袋', price: 18, cost: 10, stock: 1500, safety: 500, category: '糕点' },
    { id: 3, code: 'P003', name: '土蜂蜜罐装', spec: '500g/瓶', unit: '瓶', price: 128, cost: 76, stock: 210, safety: 60, category: '滋补' },
    { id: 4, code: 'P004', name: '腊味组合装', spec: '2kg/盒', unit: '盒', price: 168, cost: 108, stock: 96, safety: 40, category: '腊味' },
    { id: 5, code: 'P005', name: '思雨米粉干', spec: '1kg/包', unit: '包', price: 26, cost: 15, stock: 800, safety: 300, category: '干货' },
    { id: 6, code: 'P006', name: '高山茶叶礼盒', spec: '250g/盒', unit: '盒', price: 158, cost: 92, stock: 150, safety: 50, category: '茶饮' },
    { id: 7, code: 'P007', name: '红薯粉条', spec: '500g/把', unit: '把', price: 12, cost: 7, stock: 1200, safety: 400, category: '干货' },
    { id: 8, code: 'P008', name: '土榨菜籽油', spec: '1.8L/瓶', unit: '瓶', price: 79, cost: 48, stock: 260, safety: 80, category: '粮油' },
    { id: 9, code: 'P009', name: '手工红薯粉皮', spec: '300g/袋', unit: '袋', price: 15, cost: 9, stock: 640, safety: 200, category: '干货' },
    { id: 10, code: 'P010', name: '思雨坚果大礼包', spec: '1.2kg/箱', unit: '箱', price: 138, cost: 86, stock: 180, safety: 60, category: '礼盒' },
    { id: 11, code: 'P011', name: '霉豆腐瓶装', spec: '280g/瓶', unit: '瓶', price: 16, cost: 9, stock: 430, safety: 150, category: '调味' },
    { id: 12, code: 'P012', name: '野山菌干货', spec: '200g/袋', unit: '袋', price: 45, cost: 27, stock: 220, safety: 80, category: '干货' }
  ],
  purchaseOrders: [
    { id: 1, code: 'PO20261201001', store_id: 1, partner_id: 3, status: 'approved', total: 21600, creator: 'admin', remark: '原料月度采购', created_at: '2026-12-01 09:10:00' },
    { id: 2, code: 'PO20261202001', store_id: 2, partner_id: 4, status: 'draft', total: 3400, creator: 'admin', remark: '包装材料补货', created_at: '2026-12-02 10:20:00' }
  ],
  purchaseItems: [
    { id: 1, order_id: 1, product_id: 2, qty: 600, price: 10 },
    { id: 2, order_id: 1, product_id: 4, qty: 100, price: 108 },
    { id: 3, order_id: 2, product_id: 4, qty: 30, price: 108 }
  ],
  salesOrders: [
    { id: 1, code: 'SO20261201001', store_id: 1, partner_id: 1, status: 'approved', total: 26400, creator: 'admin', remark: '节庆礼盒订单', created_at: '2026-12-01 14:00:00' },
    { id: 2, code: 'SO20261202001', store_id: 3, partner_id: 2, status: 'draft', total: 3240, creator: 'admin', remark: '日常补货', created_at: '2026-12-02 15:30:00' }
  ],
  salesItems: [
    { id: 1, order_id: 1, product_id: 1, qty: 200, price: 88 },
    { id: 2, order_id: 1, product_id: 3, qty: 50, price: 128 },
    { id: 3, order_id: 2, product_id: 2, qty: 180, price: 18 }
  ],
  stockRecords: [
    { id: 1, store_id: 1, product_id: 1, type: '入库', qty: 320, balance: 320, remark: '期初建账', created_at: '2026-11-30 08:00:00' },
    { id: 2, store_id: 1, product_id: 2, type: '入库', qty: 1500, balance: 1500, remark: '期初建账', created_at: '2026-11-30 08:00:00' },
    { id: 3, store_id: 2, product_id: 5, type: '入库', qty: 800, balance: 800, remark: '期初建账', created_at: '2026-11-30 08:00:00' }
  ],
  imChannels: [
    { id: 1, code: 'CH01', name: '公司全员群', kind: 'group', members: 'admin,zhougf,liuqz,chenyl' },
    { id: 2, code: 'CH02', name: '销售一部', kind: 'group', members: 'admin,liuqz' },
    { id: 3, code: 'CH03', name: '仓储调度群', kind: 'group', members: 'admin,zhougf' }
  ],
  imMessages: [
    { id: 1, channel_id: 1, sender: 'admin', content: '各位同事早上好，今日门店巡检安排已发布，请查收 OA 公告。', created_at: '2026-12-04 08:10:00' },
    { id: 2, channel_id: 1, sender: '周桂芳', content: '生产部今日排班正常，原料库存充足。', created_at: '2026-12-04 08:20:00' },
    { id: 3, channel_id: 2, sender: '刘志强', content: 'S001 门店柑橘礼盒补货申请已提交，请审批。', created_at: '2026-12-04 08:30:00' },
    { id: 4, channel_id: 3, sender: '杨建华', content: '今日到货两车，已分别入库 S001、S002。', created_at: '2026-12-04 08:40:00' }
  ],
  mails: [
    { id: 1, folder: 'inbox', sender: 'hr@siyufood.local', receiver: 'admin@siyufood.local', subject: '12 月考勤汇总通知', body: '各位主管：请于每月 5 日前完成上月考勤核对，如有异常及时反馈人事部。', is_read: 0, created_at: '2026-12-03 09:00:00' },
    { id: 2, folder: 'inbox', sender: 'sales@siyufood.local', receiver: 'admin@siyufood.local', subject: '年末促销活动方案征求意见', body: '附件为年末促销活动草案，请各门店店长于本周内反馈意见。', is_read: 0, created_at: '2026-12-03 10:30:00' },
    { id: 3, folder: 'sent', sender: 'admin@siyufood.local', receiver: 'finance@siyufood.local', subject: '11 月门店销售报表', body: '已汇总 20 家门店 11 月销售数据，详见附件报表。', is_read: 1, created_at: '2026-12-02 16:00:00' },
    { id: 4, folder: 'draft', sender: '', receiver: 'admin@siyufood.local', subject: '致供应商的年度合作函（草稿）', body: '待补充报价与交货周期后发送。', is_read: 0, created_at: '2026-12-02 11:00:00' }
  ],
  approvals: [
    { id: 1, code: 'AP20261201001', type: '采购申请', title: '门店冬季原料补货采购', applicant: '刘志强', status: 'approved', amount: 18600, detail: '覆盖 20 家门店糕点、干货类商品补货。', created_at: '2026-12-01 09:00:00' },
    { id: 2, code: 'AP20261202001', type: '费用报销', title: '出差拜访客户差旅费报销', applicant: '陈艳丽', status: 'pending', amount: 1280, detail: '石门—常德往返交通及住宿。', created_at: '2026-12-02 14:00:00' },
    { id: 3, code: 'AP20261203001', type: '请假申请', title: '年休假 3 天', applicant: '周桂芳', status: 'pending', amount: 0, detail: '2026-12-08 至 2026-12-10。', created_at: '2026-12-03 09:30:00' }
  ],
  announcements: [
    { id: 1, title: '关于开展年末食品安全自查的通知', category: '公司公告', publisher: '行政部', content: '各门店、生产车间于本周内完成原料保质期、仓储卫生与陈列规范自查，结果报质检部。', top: 1, created_at: '2026-12-03 08:00:00' },
    { id: 2, title: '思雨食品数字化办公平台上线通知', category: '平台动态', publisher: '信息中心', content: '企业即时通、企业邮箱、OA 审批、门店进销存模块已上线，默认账号见登录页提示。', top: 1, created_at: '2026-12-03 09:00:00' },
    { id: 3, title: '冬季员工福利发放安排', category: '员工关怀', publisher: '人事部', content: '本月底前完成冬季劳保与慰问品发放，请各部门负责人领取签收。', top: 0, created_at: '2026-12-02 15:00:00' }
  ],
  schedules: [
    { id: 1, title: '月度经营分析会', owner: 'admin', start_at: '2026-12-05 09:30', end_at: '2026-12-05 11:00', place: '总部三楼会议室', remark: '各部门主管参加' },
    { id: 2, title: '门店巡检（第一批）', owner: '刘志强', start_at: '2026-12-06 08:30', end_at: '2026-12-06 17:30', place: 'S001–S005 门店', remark: '检查陈列与库存' }
  ],
  attendance: [
    { id: 1, emp: '周桂芳', day: '2026-12-03', check_in: '08:12', check_out: '17:46', status: '正常' },
    { id: 2, emp: '刘志强', day: '2026-12-03', check_in: '08:40', check_out: '18:02', status: '迟到' },
    { id: 3, emp: '陈艳丽', day: '2026-12-03', check_in: '08:05', check_out: '17:30', status: '正常' }
  ],
  cultureArticles: [
    { id: 1, kind: '企业愿景', title: '做石门老百姓放心的食品品牌', author: '行政部', summary: '以匠心守初心，让思雨食品走进千家万户。', content: '石门思雨食品有限公司立足石门本土，坚持原料可追溯、生产标准化、门店连锁化，致力于成为湘西北地区值得信赖的食品品牌。', likes: 126, created_at: '2026-11-28 10:00:00' },
    { id: 2, kind: '员工风采', title: '生产车间技能比武圆满举行', author: '工会', summary: '一线员工同台竞技，岗位技能再上新台阶。', content: '本月生产部组织切片、配料、包装三个工种技能比武，共 28 名员工参加，评选出技术能手 6 名。', likes: 88, created_at: '2026-11-29 14:00:00' },
    { id: 3, kind: '社会责任', title: '思雨食品慰问一线环卫工作者', author: '行政部', summary: '寒冬送暖，回馈地方乡亲。', content: '公司组织慰问团队为城区环卫工作者送去慰问食品礼盒，感谢他们为城市整洁付出的辛劳。', likes: 152, created_at: '2026-11-30 09:00:00' },
    { id: 4, kind: '价值观', title: '诚信 · 品质 · 协作 · 创新', author: '人事部', summary: '四项核心价值观指引日常工作与决策。', content: '诚信为本、品质为先、协作共赢、创新发展，是思雨人共同遵守的行为准则。', likes: 97, created_at: '2026-12-01 11:00:00' }
  ],
  portalInfo: {
    company: '石门思雨食品有限公司',
    slogan: '匠心食品 · 数字思雨',
    intro: '石门思雨食品有限公司是一家集食品生产、加工、连锁销售于一体的本土企业，旗下 20 家连锁超市覆盖石门县各乡镇街道，主营果业礼盒、糕点腊味、干货粮油与特色调味食品。',
    address: '湖南省常德市石门县楚江街道思雨产业园',
    phone: '0736-5018888',
    email: 'contact@siyufood.local',
    history: '公司创立于 2015 年，从一家副食门店起步，逐步建成标准化生产车间与连锁销售网络，现有员工 120 余人。'
  },
  portalNews: [
    { id: 1, title: '思雨食品数字化办公平台正式上线', category: '公司动态', summary: '即时通、邮箱、OA、进销存一体化平台投入使用。', content: '平台覆盖 20 家连锁门店的采购、销售、库存协同，以及企业即时通讯、邮箱审批与文化展示，全面提升经营效率。', publish_at: '2026-12-03 10:00:00' },
    { id: 2, title: '年末礼盒系列新品上市', category: '产品动态', summary: '柑橘礼盒、坚果大礼包、腊味组合装同步上架。', content: '本年度年末礼盒选用石门本地原料，包装升级，可在各连锁门店与线上渠道选购。', publish_at: '2026-12-02 09:00:00' },
    { id: 3, title: '通过食品安全管理自查评审', category: '质量合规', summary: '原料追溯、生产卫生、门店陈列全流程复核通过。', content: '质检部联合生产、仓储、门店完成年度食品安全自查，各项指标符合规范要求。', publish_at: '2026-12-01 16:00:00' }
  ]
};
