/** 贝尔卡帝国政治结构树（按需求逐层建立） */

export interface TreeNode {
  id: string
  label: string
  children?: TreeNode[]
}

/** 贝尔卡帝国政治结构 */
export const BELKA_POLITICS: TreeNode = {
  id: 'belka_root',
  label: '贝尔卡帝国',
  children: [
    { id: 'imperial', label: '帝国皇室', children: [
      { id: 'senate', label: '元老院', children: [
        { id: 'sen_quanyi', label: '铨议庭', children: [
          { id: 'qy_yuanlao', label: '元老局', children: [] },
          { id: 'qy_quanxu', label: '铨叙局', children: [] },
          { id: 'qy_dianzhi', label: '典制局', children: [] },
        ] },
        { id: 'sen_waijiao', label: '外务庭', children: [
          { id: 'wj_waiwu', label: '外务局', children: [] },
          { id: 'wj_fanwu', label: '藩务局', children: [] },
          { id: 'wj_lianluo', label: '联络局', children: [] },
        ] },
        { id: 'sen_xungui', label: '勋贵庭', children: [
          { id: 'xg_xunwu', label: '勋务局', children: [] },
          { id: 'xg_xialing', label: '辖领局', children: [] },
          { id: 'xg_puxi', label: '谱系局', children: [] },
        ] },
        { id: 'sen_binli', label: '宾礼庭', children: [
          { id: 'bl_dianyi', label: '典仪局', children: [] },
          { id: 'bl_xuanling', label: '宣令局', children: [] },
        ] },
        { id: 'sen_diancang', label: '典藏局', children: [] },
        { id: 'sen_yuanwu', label: '院务局', children: [] },
        { id: 'sen_guwen', label: '顾问局', children: [] },
        { id: 'sen_jiyao', label: '机要局', children: [] },
      ] },
      { id: 'marshal', label: '元帅院', children: [
        { id: 'mar_court', label: '元帅庭', children: [
          { id: 'mco_meeting', label: '元帅联席会议', children: [] },
          { id: 'mco_warplan', label: '战争规划总局', children: [] },
          { id: 'mco_coord', label: '军事统筹总局', children: [] },
          { id: 'mco_staff', label: '军事参谋总局', children: [] },
          { id: 'mco_logistics', label: '总后勤中心', children: [] },
          { id: 'mco_command', label: '总指挥中心', children: [] },
          { id: 'mco_strategy', label: '帝国战略研究中心', children: [] },
        ] },
        { id: 'mar_legion', label: '军团指挥庭', children: [
          { id: 'leg_rep', label: '军团代表局', children: [] },
          { id: 'leg_intel', label: '军团情报局', children: [] },
          { id: 'leg_equip', label: '装备管理局', children: [] },
          { id: 'leg_magic', label: '军团魔导作战统筹局', children: [] },
          { id: 'leg_legal', label: '军团法务局', children: [] },
          { id: 'leg_dispatch', label: '军团调度指挥中心', children: [] },
          { id: 'leg_hunter', label: '游猎部队指挥中心', children: [] },
        ] },
        { id: 'mar_star', label: '星界军指挥庭', children: [
          { id: 'str_rep', label: '星界军代表局', children: [] },
          { id: 'str_nav', label: '航行事务局', children: [] },
          { id: 'str_dispatch', label: '调度管理局', children: [] },
          { id: 'str_ship', label: '舰船装备局', children: [] },
          { id: 'str_coord', label: '统筹指挥中心', children: [] },
          { id: 'str_indie', label: '独立舰队管理指挥中心', children: [] },
          { id: 'str_research', label: '战略战术研究中心', children: [] },
        ] },
        { id: 'mar_magic', label: '魔法作战庭', children: [
          { id: 'mag_liaison', label: '魔导师联席会议联络中心', children: [] },
          { id: 'mag_plan', label: '魔导作战与规划总局', children: [] },
          { id: 'mag_eval', label: '战略术式评估中心', children: [] },
          { id: 'mag_supervise', label: '武装魔导师监察管理局', children: [] },
        ] },
        { id: 'mar_logistics', label: '后勤支援与战略规划庭', children: [
          { id: 'log_science', label: '帝国军事科学研究中心', children: [] },
          { id: 'log_deepintel', label: '帝国深空军事情报局', children: [] },
          { id: 'log_dispatch', label: '后勤与调度规划局', children: [] },
          { id: 'log_inspect', label: '帝国军事监察局', children: [] },
          { id: 'log_veteran', label: '荣军事务局', children: [] },
          { id: 'log_liaison', label: '星区联合联络调度中心', children: [] },
          { id: 'log_eval', label: '军事评估局', children: [] },
        ] },
        { id: 'mar_rapid', label: '快速作战指挥中心', children: [] },
        { id: 'mar_planet', label: '行星防御指挥中心', children: [] },
        { id: 'mar_patrol', label: '巡防营指挥中心', children: [] },
      ] },
      { id: 'cabinet', label: '政务院', children: [
        { id: 'cab_finance', label: '财务庭', children: [
          { id: 'fin_tax', label: '税务局', children: [] },
          { id: 'fin_budget', label: '预算局', children: [] },
        ] },
        { id: 'cab_civil', label: '民务庭', children: [
          { id: 'civ_colony', label: '殖务局', children: [] },
          { id: 'civ_general', label: '综合局', children: [] },
          { id: 'civ_liaison', label: '联络局', children: [] },
          { id: 'civ_construct', label: '建设局', children: [] },
        ] },
        { id: 'cab_commerce', label: '商务庭', children: [
          { id: 'com_trade', label: '商贸局', children: [] },
          { id: 'com_industry', label: '产业局', children: [] },
          { id: 'com_nav', label: '航行局', children: [] },
        ] },
        { id: 'cab_legal', label: '法务庭', children: [
          { id: 'leg_reg', label: '法规局', children: [] },
          { id: 'leg_arbit', label: '仲裁局', children: [] },
        ] },
        { id: 'cab_throne', label: '王庭星区政务庭', children: [
          { id: 'thr_finance', label: '财务局', children: [] },
          { id: 'thr_civil', label: '民务局', children: [] },
          { id: 'thr_commerce', label: '商务局', children: [] },
          { id: 'thr_legal', label: '法务局', children: [] },
        ] },
        { id: 'cab_pilot', label: '引航星区政务庭', children: [
          { id: 'pil_finance', label: '财务局', children: [] },
          { id: 'pil_civil', label: '民务局', children: [] },
          { id: 'pil_commerce', label: '商务局', children: [] },
          { id: 'pil_legal', label: '法务局', children: [] },
        ] },
        { id: 'cab_vortex', label: '漩涡星区政务庭', children: [
          { id: 'vor_finance', label: '财务局', children: [] },
          { id: 'vor_civil', label: '民务局', children: [] },
          { id: 'vor_commerce', label: '商务局', children: [] },
          { id: 'vor_legal', label: '法务局', children: [] },
        ] },
        { id: 'cab_sentinel', label: '哨卫星区政务庭', children: [
          { id: 'sen_finance', label: '财务局', children: [] },
          { id: 'sen_civil', label: '民务局', children: [] },
          { id: 'sen_commerce', label: '商务局', children: [] },
          { id: 'sen_legal', label: '法务局', children: [] },
        ] },
        { id: 'cab_rock', label: '磐石星区政务庭', children: [
          { id: 'rok_finance', label: '财务局', children: [] },
          { id: 'rok_civil', label: '民务局', children: [] },
          { id: 'rok_commerce', label: '商务局', children: [] },
          { id: 'rok_legal', label: '法务局', children: [] },
        ] },
        { id: 'cab_cloud', label: '云霄星区政务庭', children: [
          { id: 'clo_finance', label: '财务局', children: [] },
          { id: 'clo_civil', label: '民务局', children: [] },
          { id: 'clo_commerce', label: '商务局', children: [] },
          { id: 'clo_legal', label: '法务局', children: [] },
        ] },
        { id: 'cab_andon', label: '安东星区政务庭', children: [
          { id: 'and_finance', label: '财务局', children: [] },
          { id: 'and_civil', label: '民务局', children: [] },
          { id: 'and_commerce', label: '商务局', children: [] },
          { id: 'and_legal', label: '法务局', children: [] },
        ] },
        { id: 'cab_border', label: '边境星区政务庭', children: [
          { id: 'bor_finance', label: '财务局', children: [] },
          { id: 'bor_civil', label: '民务局', children: [] },
          { id: 'bor_commerce', label: '商务局', children: [] },
          { id: 'bor_legal', label: '法务局', children: [] },
        ] },
        { id: 'cab_stats', label: '统计局', children: [] },
        { id: 'cab_resource', label: '资源局', children: [] },
        { id: 'cab_office', label: '院务局', children: [] },
        { id: 'cab_industry', label: '工业局', children: [] },
      ] },
      { id: 'nav', label: '航务院', children: [
        { id: 'nav_affairs', label: '航务庭', children: [
          { id: 'naf_reg', label: '航行规制局', children: [] },
          { id: 'naf_staff', label: '航务参谋局', children: [] },
          { id: 'naf_stats', label: '航务统计局', children: [] },
          { id: 'naf_dispatch', label: '总调度中心', children: [] },
          { id: 'naf_manage', label: '航务管理中心', children: [] },
        ] },
        { id: 'nav_lane', label: '航道庭', children: [
          { id: 'nla_reg', label: '航道规制局', children: [] },
          { id: 'nla_engineer', label: '航道工程局', children: [] },
          { id: 'nla_affairs', label: '航道事务局', children: [] },
        ] },
        { id: 'nav_ship', label: '船务庭', children: [
          { id: 'nsh_manage', label: '舰船管理局', children: [] },
          { id: 'nsh_crew', label: '舰员管理局', children: [] },
          { id: 'nsh_arbit', label: '船务仲裁局', children: [] },
          { id: 'nsh_tech', label: '舰船技术中心', children: [] },
          { id: 'nsh_supervise', label: '舰船监管中心', children: [] },
        ] },
        { id: 'nav_reg', label: '规制庭', children: [
          { id: 'nrg_safety', label: '航行安全规制局', children: [] },
          { id: 'nrg_inspect', label: '规制监察局', children: [] },
          { id: 'nrg_danger', label: '危险品管理局', children: [] },
          { id: 'nrg_patrol', label: '巡检中心', children: [] },
          { id: 'nrg_fleet', label: '法务舰队管理中心', children: [] },
        ] },
        { id: 'nav_ftl', label: '超光速引擎管理局', children: [] },
        { id: 'nav_liaison', label: '航务联络局', children: [] },
        { id: 'nav_rescue', label: '紧急航行事件救援中心', children: [] },
      ] },
      { id: 'mage', label: '魔导师联席会议', children: [] },
    ] },
    { id: 'tianting', label: '天庭', children: [] },
    { id: 'flagship', label: '至高旗舰', children: [] },
  ],
}
