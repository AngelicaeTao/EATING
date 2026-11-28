/* ============================================================
   通大干饭图鉴 · mock 数据 / 本地存储 / 统计 / 手绘食物插画
   纯静态，无任何网络请求
   ============================================================ */
(function (global) {
  'use strict';

  /* ---------------- 基础数据 ---------------- */
  const CANTEENS = [
    { id: 'c1', name: '一食堂', short: '一食', area: '啬园校区', type: 'canteen', avgPrice: 12, walk: '3 分钟' },
    { id: 'c2', name: '二食堂', short: '二食', area: '啬园校区', type: 'canteen', avgPrice: 15, walk: '5 分钟' },
    { id: 'c3', name: '三食堂', short: '三食', area: '啬园校区', type: 'canteen', avgPrice: 16, walk: '8 分钟' },
    { id: 'c4', name: '红石榴餐厅', short: '红石榴', area: '二食堂二楼', type: 'canteen', avgPrice: 20, walk: '6 分钟' },
    { id: 'c5', name: '启秀食堂', short: '启秀', area: '启秀校区', type: 'canteen', avgPrice: 14, walk: '15 分钟' },
    { id: 'c6', name: '启东食堂', short: '启东', area: '启东校区', type: 'canteen', avgPrice: 12, walk: '20 分钟' }
  ];

  const DISHES = [
    { id: 'd01', canteenId: 'c1', name: '鱼香肉丝面', price: 6, tags: ['咸', '油'], art: 'noodle' },
    { id: 'd02', canteenId: 'c1', name: '生烫牛肉米线', price: 15, tags: ['咸', '清淡'], art: 'noodle' },
    { id: 'd03', canteenId: 'c1', name: '鲜肉馄饨', price: 10, tags: ['咸', '清淡'], art: 'dumpling' },
    { id: 'd04', canteenId: 'c1', name: '重庆小面', price: 10, tags: ['辣', '咸'], art: 'noodle' },
    { id: 'd05', canteenId: 'c1', name: '陈超凡麻辣烫', price: 15, tags: ['辣', '油'], art: 'wok' },
    { id: 'd06', canteenId: 'c1', name: '手擀面', price: 12, tags: ['咸', '清淡'], art: 'noodle' },
    { id: 'd07', canteenId: 'c1', name: '肉夹馍', price: 8, tags: ['咸', '油'], art: 'pancake' },
    { id: 'd08', canteenId: 'c1', name: '黄焖鸡米饭', price: 13, tags: ['咸', '油'], art: 'rice' },
    { id: 'd09', canteenId: 'c1', name: '螺蛳粉+炸蛋', price: 12, tags: ['辣', '咸'], art: 'noodle' },
    { id: 'd10', canteenId: 'c1', name: '水果捞', price: 12, tags: ['甜', '清淡'], art: 'milk' },
    { id: 'd11', canteenId: 'c1', name: '脆皮年糕', price: 6, tags: ['甜', '油'], art: 'skewer' },
    { id: 'd12', canteenId: 'c1', name: '烤盘饭', price: 14, tags: ['咸', '油'], art: 'rice' },
    { id: 'd13', canteenId: 'c2', name: '招牌小笼包', price: 10, tags: ['咸', '油'], art: 'dumpling' },
    { id: 'd14', canteenId: 'c2', name: '瓦香鸡米饭', price: 15, tags: ['咸', '油'], art: 'rice' },
    { id: 'd15', canteenId: 'c2', name: '酸菜鱼', price: 18, tags: ['辣', '咸'], art: 'fish' },
    { id: 'd16', canteenId: 'c2', name: '鸡公煲', price: 18, tags: ['咸', '油'], art: 'wok' },
    { id: 'd17', canteenId: 'c2', name: '地锅鸡', price: 22, tags: ['辣', '咸'], art: 'wok' },
    { id: 'd18', canteenId: 'c2', name: '香辣烤鱼', price: 25, tags: ['辣', '油'], art: 'fish' },
    { id: 'd19', canteenId: 'c2', name: '鸭血粉丝汤', price: 12, tags: ['咸', '清淡'], art: 'soup' },
    { id: 'd20', canteenId: 'c2', name: '山东杂粮煎饼', price: 8, tags: ['咸'], art: 'pancake' },
    { id: 'd21', canteenId: 'c3', name: '猪肚鸡', price: 18, tags: ['咸', '清淡'], art: 'soup' },
    { id: 'd22', canteenId: 'c3', name: '阿明生煎', price: 12, tags: ['咸', '油'], art: 'dumpling' },
    { id: 'd23', canteenId: 'c3', name: '石锅拌饭', price: 14, tags: ['辣', '油'], art: 'rice' },
    { id: 'd24', canteenId: 'c3', name: '热卤拌饭', price: 14, tags: ['咸', '油'], art: 'rice' },
    { id: 'd25', canteenId: 'c3', name: '香辣鸡腿堡', price: 20, tags: ['咸', '油'], art: 'skewer' },
    { id: 'd26', canteenId: 'c3', name: '喜茶多肉葡萄', price: 22, tags: ['甜'], art: 'milk' },
    { id: 'd27', canteenId: 'c4', name: '新疆大盘鸡', price: 20, tags: ['辣', '咸'], art: 'wok' },
    { id: 'd28', canteenId: 'c4', name: '孜然羊肉', price: 22, tags: ['辣', '咸'], art: 'wok' },
    { id: 'd29', canteenId: 'c4', name: '兰州拉面', price: 12, tags: ['咸', '清淡'], art: 'noodle' },
    { id: 'd30', canteenId: 'c4', name: '手抓羊排', price: 25, tags: ['咸', '油'], art: 'skewer' },
    { id: 'd31', canteenId: 'c5', name: '小笼包', price: 10, tags: ['咸', '油'], art: 'dumpling' },
    { id: 'd32', canteenId: 'c5', name: '麻辣香锅', price: 16, tags: ['辣', '油'], art: 'wok' },
    { id: 'd33', canteenId: 'c5', name: '启秀鸭血粉丝', price: 12, tags: ['咸', '清淡'], art: 'soup' },
    { id: 'd34', canteenId: 'c5', name: '煎饼果子', price: 8, tags: ['咸'], art: 'pancake' },
    { id: 'd35', canteenId: 'c6', name: '基本大伙', price: 10, tags: ['咸', '清淡'], art: 'rice' },
    { id: 'd36', canteenId: 'c6', name: '粉面', price: 12, tags: ['咸'], art: 'noodle' }
  ];

  /* ---------------- 示例手账（近 14 天 30 条） ---------------- */
  // [几天前, 菜品, 实付价, 评分, 排队分钟, 备注]
  const SEED_ROWS = [
    [0, 'd05', 15, 4, 10, '陈超凡麻辣烫，四勺麻油两勺麻酱，学生标配'],
    [0, 'd26', 22, 5, 6, '喜茶多肉葡萄，下午续命'],
    [0, 'd03', 10, 4, 3, '鲜肉馄饨配隔壁馅饼，小份也够'],
    [1, 'd12', 14, 3, 8, '烤盘饭铁板味足，就是吃完有点油'],
    [1, 'd11', 6, 4, 2, '脆皮年糕，孜然味最稳'],
    [2, 'd02', 15, 5, 5, '生烫牛肉米线，牛肉现烫，汤清味鲜'],
    [2, 'd10', 12, 4, 0, '水果捞加椰奶，饭后刚刚好'],
    [2, 'd30', 25, 5, 9, '手抓羊排，红石榴的，聚餐必点'],
    [3, 'd09', 12, 5, 15, '螺蛳粉加炸蛋，一食堂二楼排队王'],
    [3, 'd22', 12, 4, 4, '阿明生煎底脆汁多，小心烫嘴'],
    [4, 'd08', 13, 4, 6, '黄焖鸡加金针菇，汁拌饭绝了'],
    [4, 'd14', 15, 5, 8, '瓦香鸡米饭，二食堂排队也值'],
    [5, 'd15', 18, 5, 12, '酸菜鱼两个人分刚好，米饭免费续'],
    [5, 'd13', 10, 4, 2, '招牌小笼包，皮薄汤多'],
    [6, 'd23', 14, 4, 7, '石锅拌饭锅巴是灵魂，记得拌开'],
    [6, 'd25', 20, 3, 5, '香辣鸡腿堡，赶时间的选择'],
    [7, 'd06', 12, 4, 5, '手擀面碗比脸大，汤头爽口'],
    [7, 'd20', 8, 4, 3, '山东杂粮煎饼，加蛋加肠'],
    [8, 'd27', 20, 5, 9, '新疆大盘鸡，红石榴的，辣得过瘾'],
    [8, 'd26', 22, 4, 2, '多肉葡萄，少冰三分糖'],
    [9, 'd01', 6, 4, 11, '鱼香肉丝面，6 元起，月底救星'],
    [9, 'd31', 10, 4, 3, '启秀小笼包，早上第一笼最香'],
    [10, 'd17', 22, 4, 6, '地锅鸡，宿舍四人拼一锅'],
    [10, 'd19', 12, 4, 1, '鸭血粉丝汤，南京口味'],
    [11, 'd04', 10, 4, 5, '重庆小面，辣度可调，加辣更香'],
    [11, 'd35', 10, 3, 2, '启东基本大伙，便宜管饱'],
    [12, 'd16', 18, 4, 8, '鸡公煲，汤汁拌饭能吃两碗'],
    [12, 'd29', 12, 5, 2, '兰州拉面，红石榴窗口，清汤牛肉香'],
    [13, 'd21', 18, 4, 10, '猪肚鸡，三食堂一楼，冬天暖胃'],
    [13, 'd34', 8, 3, 3, '煎饼果子，启秀的固定早餐']
  ];

  /* ---------------- 社区帖子 ---------------- */
  const POSTS = [
    { id: 'p01', author: '王同学', avatar: '王', dishId: 'd05', rating: 5, price: 15, note: '陈超凡麻辣烫，四勺麻油两勺麻酱，窗口阿姨都认识我了。', likes: 128, comments: 23, time: '12 分钟前', canteenId: 'c1' },
    { id: 'p02', author: '陈饭团', avatar: '陈', dishId: 'd09', rating: 5, price: 12, note: '螺蛳粉加炸蛋，一食堂二楼排队 15 分钟也值。', likes: 96, comments: 18, time: '28 分钟前', canteenId: 'c1' },
    { id: 'p03', author: '阿哲', avatar: '哲', dishId: 'd06', rating: 4, price: 12, note: '手擀面碗比脸大，汤头爽口，建议错峰来。', likes: 74, comments: 9, time: '1 小时前', canteenId: 'c1' },
    { id: 'p04', author: '小满', avatar: '满', dishId: 'd26', rating: 5, price: 22, note: '喜茶多肉葡萄少冰三分糖，三食堂打卡标配。', likes: 210, comments: 31, time: '2 小时前', canteenId: 'c3' },
    { id: 'p05', author: '南区干饭王', avatar: '南', dishId: 'd17', rating: 4, price: 22, note: '二食堂地锅鸡，宿舍四个人拼一锅，饼蘸汤绝了。', likes: 188, comments: 26, time: '3 小时前', canteenId: 'c2' },
    { id: 'p06', author: '李不饿', avatar: '李', dishId: 'd15', rating: 5, price: 18, note: '二食堂酸菜鱼，两个人 36 块，米饭免费续。', likes: 143, comments: 12, time: '4 小时前', canteenId: 'c2' },
    { id: 'p07', author: '周周', avatar: '周', dishId: 'd27', rating: 5, price: 20, note: '红石榴餐厅新疆大盘鸡，土豆软糯，辣得过瘾。', likes: 67, comments: 5, time: '5 小时前', canteenId: 'c4' },
    { id: 'p08', author: '干饭猫', avatar: '猫', dishId: 'd23', rating: 4, price: 14, note: '三食堂石锅拌饭，锅巴是灵魂，记得拌开。', likes: 52, comments: 6, time: '6 小时前', canteenId: 'c3' },
    { id: 'p09', author: '徐同学', avatar: '徐', dishId: 'd20', rating: 4, price: 8, note: '二食堂山东杂粮煎饼，加蛋加肠，晚自习前的固定节目。', likes: 41, comments: 3, time: '8 小时前', canteenId: 'c2' },
    { id: 'p10', author: '杨梅', avatar: '杨', dishId: 'd10', rating: 5, price: 12, note: '一食堂二楼水果捞，酸奶椰奶都能加，饭后解腻。', likes: 89, comments: 7, time: '昨天', canteenId: 'c1' },
    { id: 'p11', author: '宿舍长', avatar: '舍', dishId: 'd14', rating: 4, price: 15, note: '瓦香鸡米饭，二食堂排队王，年糕鸡也好吃。', likes: 33, comments: 4, time: '昨天', canteenId: 'c2' },
    { id: 'p12', author: '夜宵协会', avatar: '夜', dishId: 'd22', rating: 5, price: 12, note: '阿明生煎，底脆汁多，三食堂二楼夜宵首选。', likes: 156, comments: 22, time: '昨天', canteenId: 'c3' }
  ];

  /* ---------------- 档口（字段与服务端 Dish.stall / Dish.floor 一致） ---------------- */
  const DISH_STALL = {
    d01: ['28号窗口', '一楼'], d02: ['生烫牛肉米线', '一楼'], d03: ['炊思源馄饨', '一楼'],
    d04: ['重庆小面', '一楼'], d05: ['陈超凡麻辣烫', '二楼'], d06: ['大大大碗面', '一楼'],
    d07: ['2号窗口', '一楼'], d08: ['黄焖鸡米饭', '一楼'], d09: ['螺蛳粉档口', '二楼'],
    d10: ['水果捞', '二楼'], d11: ['22号窗口', '一楼'], d12: ['烤盘饭', '二楼'],
    d13: ['小笼包', '一楼'], d14: ['瓦香鸡', '一楼'], d15: ['9号窗口', '二楼'],
    d16: ['鸡公煲', '二楼'], d17: ['地锅鸡', '二楼'], d18: ['香辣烤鱼', '二楼'],
    d19: ['鸭血粉丝汤', '一楼'], d20: ['15号窗口', '一楼'], d21: ['猪肚鸡', '一楼'],
    d22: ['阿明生煎', '二楼'], d23: ['石锅拌饭', '一楼'], d24: ['清真·靠左二窗口', '二楼'],
    d25: ['肯德基', '一楼'], d26: ['喜茶', '一楼'], d27: ['红石榴餐厅', '二楼'],
    d28: ['红石榴餐厅', '二楼'], d29: ['红石榴拉面窗口', '二楼'], d30: ['红石榴餐厅', '二楼'],
    d31: ['启秀食堂档口', ''], d32: ['启秀食堂档口', ''], d33: ['启秀食堂档口', ''],
    d34: ['启秀食堂档口', ''], d35: ['启东食堂档口', ''], d36: ['启东食堂档口', '']
  };

  DISHES.forEach(function (d) {
    const meta = DISH_STALL[d.id];
    if (meta) {
      d.stall = meta[0];
      d.floor = meta[1];
    }
  });

  function stallOfRecord(r) {
    if (!r) return '';
    if (r.stallName) return r.stallName;
    const d = dishOf(r.dishId);
    return d && d.stall ? d.stall : '';
  }

  const USER = { name: '小卢', avatar: '卢', title: '干饭一级选手', no: '114514' };

  /* ---------------- 工具 ---------------- */
  const WEEK_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function dayKey(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function startOfDay(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function byId(list, id) {
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  const canteenOf = function (id) {
    return byId(CANTEENS, id);
  };
  const dishOf = function (id) {
    return byId(DISHES, id);
  };

  function fmtStamp(ts) {
    const d = new Date(ts);
    const now = new Date();
    const t0 = startOfDay(now);
    const dd = startOfDay(d);
    const diff = Math.round((t0 - dd) / 86400000);
    let day;
    if (diff === 0) day = '今天';
    else if (diff === 1) day = '昨天';
    else if (diff === 2) day = '前天';
    else day = d.getMonth() + 1 + '月' + d.getDate() + '日';
    return day + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function starsHTML(n) {
    let out = '<span class="stars">';
    for (let i = 1; i <= 5; i++) {
      out += '<span' + (i <= n ? '' : ' class="off"') + '>★</span>';
    }
    return out + '</span>';
  }

  /* ---------------- 手绘食物插画 ---------------- */
  const INK = '#2B251D';
  const C = {
    red: '#D9583B',
    orange: '#E8873A',
    yellow: '#F2C14E',
    green: '#7FA05A',
    darkGreen: '#4F6F3E',
    brown: '#A9703F',
    deepBrown: '#7A4A28',
    cream: '#F6E7C8',
    white: '#FFFDF5',
    pink: '#E9A0A0',
    tea: '#C98B5E',
    boba: '#4A3020'
  };
  const ST = 'stroke="' + INK + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';

  function svgWrap(inner) {
    return '<svg class="food-art" viewBox="0 0 160 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">' + inner + '</svg>';
  }

  function steam(x, y) {
    return '<path class="steam" d="M' + x + ' ' + y + ' q-6 -7 0 -14 q6 -7 0 -14" fill="none" stroke="#9B8A70" stroke-width="2" stroke-linecap="round"/>';
  }

  function artWok() {
    return svgWrap(
      '<ellipse cx="80" cy="100" rx="46" ry="7" fill="rgba(43,37,29,.10)"/>' +
        '<path d="M30 60 Q80 116 130 60 Z" fill="' + C.deepBrown + '" ' + ST + '/>' +
        '<path d="M30 60 L16 50 M130 60 L144 50" ' + ST + '/>' +
        '<path d="M24 60 Q80 80 136 60" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>' +
        '<ellipse cx="80" cy="58" rx="45" ry="13" fill="' + C.orange + '" ' + ST + '/>' +
        '<circle cx="58" cy="54" r="7" fill="' + C.red + '" ' + ST + '/>' +
        '<circle cx="78" cy="51" r="8" fill="' + C.cream + '" ' + ST + '/>' +
        '<circle cx="99" cy="55" r="6" fill="' + C.green + '" ' + ST + '/>' +
        '<circle cx="68" cy="62" r="5" fill="' + C.yellow + '" ' + ST + '/>' +
        '<path d="M88 62 q5 -5 10 0 M46 60 q4 -4 8 0" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>' +
        steam(64, 36) + steam(88, 34)
    );
  }

  function artNoodle() {
    return svgWrap(
      '<ellipse cx="80" cy="102" rx="48" ry="7" fill="rgba(43,37,29,.10)"/>' +
        '<path d="M26 62 Q80 122 134 62 Z" fill="' + C.cream + '" ' + ST + '/>' +
        '<path d="M24 62 Q80 80 136 62" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M46 56 q9 -14 18 0 q9 14 18 0 q9 -14 18 0" fill="none" stroke="' + C.yellow + '" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M52 62 q9 -12 18 0 q9 12 18 0" fill="none" stroke="#EFD58E" stroke-width="4" stroke-linecap="round"/>' +
        '<circle cx="58" cy="50" r="8" fill="' + C.white + '" ' + ST + '/>' +
        '<circle cx="58" cy="50" r="3.6" fill="' + C.yellow + '" ' + ST + '/>' +
        '<path d="M104 48 q7 -6 14 0" fill="none" stroke="' + C.green + '" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M42 48 l6 -2 M96 40 l5 3" stroke="' + C.red + '" stroke-width="3" stroke-linecap="round"/>' +
        steam(78, 36) + steam(98, 40)
    );
  }

  function artRice() {
    return svgWrap(
      '<ellipse cx="80" cy="101" rx="50" ry="8" fill="rgba(43,37,29,.10)"/>' +
        '<ellipse cx="80" cy="92" rx="50" ry="12" fill="' + C.cream + '" ' + ST + '/>' +
        '<path d="M42 88 Q46 56 80 52 Q114 56 118 88 Z" fill="' + C.white + '" ' + ST + '/>' +
        '<rect x="60" y="52" width="16" height="14" rx="4" transform="rotate(-10 68 59)" fill="' + C.brown + '" ' + ST + '/>' +
        '<rect x="82" y="56" width="17" height="13" rx="4" transform="rotate(8 90 62)" fill="' + C.orange + '" ' + ST + '/>' +
        '<circle cx="73" cy="46" r="7" fill="' + C.green + '" ' + ST + '/>' +
        '<circle cx="92" cy="45" r="6" fill="' + C.darkGreen + '" ' + ST + '/>' +
        '<path d="M54 70 q10 5 20 1 M84 78 q10 4 20 -1" fill="none" stroke="' + C.deepBrown + '" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="72" cy="66" r="1.4" fill="' + INK + '"/><circle cx="88" cy="70" r="1.4" fill="' + INK + '"/>' +
        '<path d="M100 40 q4 -6 9 -4" fill="none" stroke="' + C.green + '" stroke-width="2" stroke-linecap="round"/>'
    );
  }

  function artMilk() {
    return svgWrap(
      '<ellipse cx="80" cy="105" rx="30" ry="6" fill="rgba(43,37,29,.10)"/>' +
        '<path d="M56 34 L104 34 L97 100 Q80 107 63 100 Z" fill="' + C.tea + '" ' + ST + '/>' +
        '<rect x="51" y="27" width="58" height="9" rx="4" fill="' + C.cream + '" ' + ST + '/>' +
        '<path d="M97 12 L78 36" stroke="' + C.red + '" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M68 46 L66 88" stroke="rgba(255,253,245,.55)" stroke-width="3" stroke-linecap="round"/>' +
        '<rect x="63" y="58" width="34" height="15" rx="4" fill="' + C.white + '" opacity=".8"/>' +
        '<path d="M70 65 h20 M70 69 h12" stroke="' + C.tea + '" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="71" cy="93" r="4" fill="' + C.boba + '"/>' +
        '<circle cx="81" cy="96" r="4" fill="' + C.boba + '"/>' +
        '<circle cx="90" cy="92" r="4" fill="' + C.boba + '"/>' +
        '<path d="M103 40 q7 8 7 18" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>'
    );
  }

  function artDumpling() {
    return svgWrap(
      '<ellipse cx="80" cy="102" rx="48" ry="6" fill="rgba(43,37,29,.10)"/>' +
        '<path d="M32 76 L128 76 L120 100 L40 100 Z" fill="' + C.tea + '" ' + ST + '/>' +
        '<ellipse cx="80" cy="76" rx="48" ry="11" fill="#E3B97F" ' + ST + '/>' +
        '<path d="M44 82 v14 M58 84 v14 M72 85 v14 M88 85 v14 M102 84 v14 M116 82 v14" stroke="rgba(43,37,29,.35)" stroke-width="1.6" stroke-linecap="round"/>' +
        '<circle cx="59" cy="72" r="17" fill="' + C.cream + '" ' + ST + '/>' +
        '<circle cx="96" cy="70" r="16" fill="' + C.cream + '" ' + ST + '/>' +
        '<circle cx="78" cy="56" r="15" fill="' + C.white + '" ' + ST + '/>' +
        '<path d="M52 72 q7 -8 14 0 M89 70 q7 -8 14 0 M70 56 q8 -8 16 0" fill="none" stroke="' + INK + '" stroke-width="1.6" stroke-linecap="round"/>' +
        steam(60, 44) + steam(94, 42)
    );
  }

  function artSkewer() {
    return svgWrap(
      '<ellipse cx="80" cy="104" rx="46" ry="6" fill="rgba(43,37,29,.10)"/>' +
        '<path d="M34 100 L74 24 M68 102 L104 22 M100 102 L126 34" stroke="' + C.brown + '" stroke-width="3.4" stroke-linecap="round"/>' +
        '<rect x="52" y="62" width="14" height="14" rx="3" transform="rotate(-18 59 69)" fill="' + C.red + '" ' + ST + '/>' +
        '<rect x="65" y="46" width="14" height="14" rx="3" transform="rotate(-18 72 53)" fill="' + C.yellow + '" ' + ST + '/>' +
        '<rect x="78" y="30" width="13" height="13" rx="3" transform="rotate(-18 84 36)" fill="' + C.green + '" ' + ST + '/>' +
        '<rect x="77" y="64" width="14" height="14" rx="3" transform="rotate(-16 84 71)" fill="' + C.orange + '" ' + ST + '/>' +
        '<rect x="89" y="46" width="13" height="13" rx="3" transform="rotate(-16 95 52)" fill="' + C.red + '" ' + ST + '/>' +
        '<rect x="100" y="30" width="12" height="12" rx="3" transform="rotate(-16 106 36)" fill="' + C.yellow + '" ' + ST + '/>' +
        '<rect x="105" y="72" width="13" height="13" rx="3" transform="rotate(-12 111 78)" fill="' + C.green + '" ' + ST + '/>' +
        '<rect x="117" y="55" width="12" height="12" rx="3" transform="rotate(-12 123 61)" fill="' + C.orange + '" ' + ST + '/>' +
        '<circle cx="46" cy="84" r="2" fill="' + C.red + '"/><circle cx="92" cy="88" r="2" fill="' + C.red + '"/>' +
        '<path d="M40 92 q4 3 8 0" fill="none" stroke="' + INK + '" stroke-width="1.6" stroke-linecap="round"/>'
    );
  }

  function artFish() {
    return svgWrap(
      '<ellipse cx="80" cy="103" rx="48" ry="7" fill="rgba(43,37,29,.10)"/>' +
        '<path d="M26 66 Q80 120 134 66 Z" fill="' + C.white + '" ' + ST + '/>' +
        '<path d="M24 66 Q80 84 136 66" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>' +
        '<ellipse cx="80" cy="64" rx="42" ry="11" fill="' + C.yellow + '" ' + ST + '/>' +
        '<path d="M50 62 q8 -10 16 0 q-8 8 -16 0 Z" fill="' + C.white + '" ' + ST + '/>' +
        '<path d="M78 58 q8 -10 16 0 q-8 8 -16 0 Z" fill="' + C.pink + '" ' + ST + '/>' +
        '<path d="M104 64 q6 -8 12 0 q-6 7 -12 0 Z" fill="' + C.white + '" ' + ST + '/>' +
        '<circle cx="64" cy="74" r="3.4" fill="' + C.red + '" ' + ST + '/>' +
        '<circle cx="94" cy="72" r="3.2" fill="' + C.red + '" ' + ST + '/>' +
        '<path d="M46 54 q5 -5 10 -1 M108 52 q5 -4 9 1" fill="none" stroke="' + C.green + '" stroke-width="3" stroke-linecap="round"/>' +
        steam(74, 36) + steam(96, 38)
    );
  }

  function artSoup() {
    return svgWrap(
      '<ellipse cx="80" cy="104" rx="44" ry="6" fill="rgba(43,37,29,.10)"/>' +
        '<path d="M30 68 Q80 116 130 68 Z" fill="' + C.cream + '" ' + ST + '/>' +
        '<path d="M28 68 Q80 84 132 68" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>' +
        '<ellipse cx="80" cy="66" rx="38" ry="9" fill="#E9D3A5" ' + ST + '/>' +
        '<path d="M52 64 q6 -7 12 0 q6 7 12 0" fill="none" stroke="' + C.white + '" stroke-width="5" stroke-linecap="round"/>' +
        '<circle cx="92" cy="61" r="4" fill="' + C.red + '" ' + ST + '/>' +
        '<circle cx="66" cy="58" r="3.2" fill="' + C.red + '" ' + ST + '/>' +
        '<circle cx="100" cy="70" r="3" fill="' + C.white + '" ' + ST + '/>' +
        '<path d="M118 44 q9 6 10 16" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>' +
        '<ellipse cx="127" cy="64" rx="7" ry="5" fill="' + C.cream + '" ' + ST + '/>' +
        steam(72, 40) + steam(92, 42)
    );
  }

  function artPancake() {
    return svgWrap(
      '<ellipse cx="80" cy="104" rx="44" ry="6" fill="rgba(43,37,29,.10)"/>' +
        '<g transform="rotate(-8 80 70)">' +
        '<rect x="30" y="52" width="98" height="30" rx="15" fill="' + C.cream + '" ' + ST + '/>' +
        '<rect x="42" y="60" width="42" height="12" rx="6" fill="' + C.orange + '" ' + ST + '/>' +
        '<path d="M46 66 h30" stroke="' + C.red + '" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M52 60 q3 -4 6 0 M64 61 q3 -4 6 0" fill="none" stroke="' + C.green + '" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="112" cy="67" r="10" fill="' + C.yellow + '" ' + ST + '/>' +
        '<circle cx="112" cy="67" r="4" fill="' + C.orange + '"/>' +
        '<path d="M30 82 q26 8 52 0 q26 -8 46 4" fill="none" stroke="' + C.white + '" stroke-width="8" stroke-linecap="round" opacity=".8"/>' +
        '</g>' +
        '<path d="M118 34 l4 -8 M126 40 l7 -5" stroke="' + C.orange + '" stroke-width="2.4" stroke-linecap="round"/>'
    );
  }

  function foodArt(kind) {
    const map = {
      wok: artWok,
      noodle: artNoodle,
      rice: artRice,
      milk: artMilk,
      dumpling: artDumpling,
      skewer: artSkewer,
      fish: artFish,
      soup: artSoup,
      pancake: artPancake
    };
    return (map[kind] || artRice)();
  }

  /* ---------------- 种子记录 ---------------- */
  function buildSeed() {
    const list = SEED_ROWS.map(function (row, i) {
      // 服务端目录的菜品 ID 与本地 mock 不同，找不到时按顺序取当前目录里的菜品
      const dish = dishOf(row[1]) || DISHES[i % Math.max(1, DISHES.length)];
      if (!dish) return null;
      const d = new Date();
      d.setDate(d.getDate() - row[0]);
      const hours = [12, 18, 20, 11];
      d.setHours(hours[i % 4], (i * 11) % 60, 0, 0);
      return {
        id: 'seed-' + i,
        ts: d.toISOString(),
        canteenId: dish.canteenId,
        stallName: dish.stall || '',
        dishId: dish.id,
        dishName: dish.name,
        price: row[2],
        rating: row[3],
        queue: row[4],
        note: row[5],
        art: dish.art
      };
    }).filter(Boolean);
    list.sort(function (a, b) {
      return new Date(b.ts) - new Date(a.ts);
    });
    return list;
  }

  /* ---------------- 本地存储 ---------------- */
  const KEY = 'tdgf.records.v1';
  let memory = null;

  function readRecords() {
    if (memory) return memory.slice();
    try {
      const raw = global.localStorage.getItem(KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length) {
          memory = arr;
          return arr.slice();
        }
      }
    } catch (e) {
      /* file:// 下部分浏览器禁用 localStorage，退回内存 */
    }
    const seed = buildSeed();
    writeRecords(seed);
    return seed.slice();
  }

  function writeRecords(list) {
    memory = list.slice();
    try {
      global.localStorage.setItem(KEY, JSON.stringify(list));
    } catch (e) {
      /* ignore */
    }
  }

  function addRecord(rec) {
    const list = readRecords();
    list.unshift(rec);
    writeRecords(list);
    return list;
  }

  function resetRecords() {
    memory = null;
    try {
      global.localStorage.removeItem(KEY);
    } catch (e) {
      /* ignore */
    }
    return readRecords();
  }

  function removeRecord(id) {
    const list = readRecords().filter(function (r) {
      return r.id !== id;
    });
    writeRecords(list);
    return list;
  }

  /* ---------------- 社区：用户自己发布的帖子 ---------------- */
  const POSTS_KEY = 'tdgf.posts.v1';
  let postMemory = null;

  function readUserPosts() {
    if (!global.localStorage) {
      return postMemory ? postMemory.slice() : [];
    }
    try {
      const raw = global.localStorage.getItem(POSTS_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          postMemory = arr;
          return arr.slice();
        }
      }
      return postMemory ? postMemory.slice() : [];
    } catch (e) {
      return postMemory ? postMemory.slice() : [];
    }
  }

  function writeUserPosts(list) {
    postMemory = list.slice();
    try {
      if (global.localStorage) {
        global.localStorage.setItem(POSTS_KEY, JSON.stringify(list));
      }
    } catch (e) {
      /* ignore */
    }
  }

  function hasRecordPost(recordId) {
    return readUserPosts().some(function (p) {
      return p.recordId === recordId;
    });
  }

  function addPostFromRecord(rec) {
    if (!rec) return null;
    const posts = readUserPosts();
    const existing = posts.filter(function (p) {
      return p.recordId === rec.id;
    })[0];
    if (existing) return existing;

    const dish = dishOf(rec.dishId);
    const ts = new Date();
    const post = {
      id: 'up-' + Date.now(),
      author: USER.name,
      avatar: USER.avatar,
      authorId: 'me',
      mine: true,
      stallName: rec.stallName || (dish ? dish.stall : '') || '',
      dishId: rec.dishId || null,
      dishName: rec.dishName || (dish ? dish.name : '一餐'),
      art: rec.art || (dish ? dish.art : 'rice'),
      rating: rec.rating,
      price: rec.price,
      note: rec.note || '这一餐，值得记一笔。',
      likes: 0,
      comments: 0,
      time: fmtStamp(ts.toISOString()),
      ts: ts.toISOString(),
      canteenId: rec.canteenId,
      recordId: rec.id
    };
    posts.unshift(post);
    writeUserPosts(posts);
    return post;
  }

  function removeUserPost(id) {
    const posts = readUserPosts().filter(function (p) {
      return p.id !== id;
    });
    writeUserPosts(posts);
    return posts;
  }

  const PostStore = {
    all: function () {
      return readUserPosts().concat(POSTS);
    },
    isMine: function (p) {
      return !!(p && (p.mine === true || p.authorId === 'me'));
    },
    hasRecord: hasRecordPost,
    addFromRecord: addPostFromRecord,
    remove: removeUserPost
  };

  /* ---------------- 统计 ---------------- */
  function sum(list, fn) {
    return list.reduce(function (acc, item) {
      return acc + fn(item);
    }, 0);
  }

  function computeStats(records) {
    const now = new Date();
    const t0 = startOfDay(now);
    const weekStart = new Date(t0);
    weekStart.setDate(weekStart.getDate() - 6);

    const week = records.filter(function (r) {
      return new Date(r.ts) >= weekStart;
    });
    const prevStart = new Date(weekStart);
    prevStart.setDate(prevStart.getDate() - 7);
    const prev = records.filter(function (r) {
      const d = new Date(r.ts);
      return d >= prevStart && d < weekStart;
    });

    const weekSpend = sum(week, function (r) {
      return Number(r.price) || 0;
    });
    const prevSpend = sum(prev, function (r) {
      return Number(r.price) || 0;
    });
    const delta = prevSpend ? Math.round(((weekSpend - prevSpend) / prevSpend) * 100) : null;

    // 连续打卡天数
    const keys = {};
    records.forEach(function (r) {
      keys[dayKey(new Date(r.ts))] = true;
    });
    let streak = 0;
    let cursor = new Date(t0);
    if (!keys[dayKey(cursor)]) cursor.setDate(cursor.getDate() - 1);
    while (keys[dayKey(cursor)]) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }

    // 近 7 天花费趋势
    const trend = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(t0);
      d.setDate(d.getDate() - i);
      trend.push({ key: dayKey(d), label: WEEK_CN[d.getDay()], value: 0 });
    }
    week.forEach(function (r) {
      const k = dayKey(new Date(r.ts));
      for (let i = 0; i < trend.length; i++) {
        if (trend[i].key === k) trend[i].value += Number(r.price) || 0;
      }
    });

    // 口味雷达（本周）
    const taste = { 辣: 0, 甜: 0, 咸: 0, 油: 0, 清淡: 0 };
    const radarBase = week.length ? week : records;
    radarBase.forEach(function (r) {
      const dish = dishOf(r.dishId);
      if (!dish) return;
      dish.tags.forEach(function (t) {
        if (taste[t] !== undefined) taste[t]++;
      });
    });
    const maxTaste = Math.max(1, Math.max.apply(null, Object.keys(taste).map(function (k) {
      return taste[k];
    })));
    const radar = Object.keys(taste).map(function (k) {
      return { label: k, value: taste[k] / maxTaste };
    });

    // 档口榜（本周，样本不足时用全部）
    const rankBase = week.length >= 6 ? week : records;
    const groups = {};
    rankBase.forEach(function (r) {
      const stallName = stallOfRecord(r);
      const key = stallName ? 'stall:' + r.canteenId + ':' + stallName : 'canteen:' + r.canteenId;
      if (!groups[key]) groups[key] = { stallName: stallName, canteenId: r.canteenId, n: 0, rating: 0, spend: 0 };
      const g = groups[key];
      g.n++;
      g.rating += r.rating;
      g.spend += Number(r.price) || 0;
    });
    let rank = Object.keys(groups).map(function (id) {
      const g = groups[id];
      const c = canteenOf(g.canteenId);
      const avgRating = g.rating / g.n;
      const avgPrice = g.spend / g.n;
      const score = avgRating * 10 + Math.max(0, 20 - avgPrice);
      return {
        canteenId: g.canteenId,
        stallName: g.stallName || null,
        name: g.stallName || (c ? c.name : id),
        sub: g.stallName && c ? c.name : '',
        short: g.stallName || (c ? c.short : id),
        n: g.n,
        avgRating: avgRating,
        avgPrice: avgPrice,
        score: score
      };
    });
    rank.sort(function (a, b) {
      return b.score - a.score;
    });
    const maxScore = rank.length ? rank[0].score : 1;
    rank = rank.map(function (r) {
      r.pct = Math.round((r.score / maxScore) * 100);
      return r;
    });

    // 探店足迹（历史）
    const visited = {};
    records.forEach(function (r) {
      visited[r.canteenId] = true;
    });
    const visitedIds = Object.keys(visited);

    return {
      weekSpend: weekSpend,
      prevSpend: prevSpend,
      delta: delta,
      weekMeals: week.length,
      avgPrice: week.length ? Math.round(weekSpend / week.length) : 0,
      streak: streak,
      trend: trend,
      radar: radar,
      rank: rank,
      visitedIds: visitedIds,
      totalPoints: CANTEENS.length
    };
  }

  /* ---------------- 社区衍生 ---------------- */
  function hotDishes() {
    const map = {};
    PostStore.all().forEach(function (p) {
      if (!p.dishId) return;
      if (!map[p.dishId]) map[p.dishId] = { dishId: p.dishId, count: 0, likes: 0 };
      map[p.dishId].count++;
      map[p.dishId].likes += p.likes;
    });
    return Object.keys(map)
      .map(function (id) {
        const dish = dishOf(id);
        return {
          dishId: id,
          name: dish ? dish.name : id,
          canteen: dish ? canteenOf(dish.canteenId) : null,
          count: map[id].count,
          likes: map[id].likes
        };
      })
      .sort(function (a, b) {
        return b.likes - a.likes;
      })
      .slice(0, 5);
  }

  function activeUsers() {
    const map = {};
    PostStore.all().forEach(function (p) {
      if (!map[p.author]) map[p.author] = { author: p.author, avatar: p.avatar, posts: 0, likes: 0 };
      map[p.author].posts++;
      map[p.author].likes += p.likes;
    });
    return Object.keys(map)
      .map(function (k) {
        return map[k];
      })
      .sort(function (a, b) {
        return b.likes - a.likes;
      })
      .slice(0, 6);
  }

  /* ---------------- 全校汇总（后续由服务端计算，这里先以 mock 接口占位） ---------------- */
  function buildSchoolTrend() {
    const values = [1468, 1580, 1723, 1602, 1890, 1765, 1842];
    return values.map(function (v, i) {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return { label: d.getMonth() + 1 + '/' + d.getDate(), value: v };
    });
  }

  const SCHOOL_STATS = {
    source: 'mock',
    updatedAt: '今日 21:00',
    kpi: {
      todayCheckins: 1842,
      todayDelta: 8.4,
      activeUsers: 3206,
      avgPrice: 13.6,
      canteenCount: 6
    },
    trend: buildSchoolTrend(),
    taste: [
      { label: '辣', value: 1, pct: 34 },
      { label: '甜', value: 0.48, pct: 16 },
      { label: '咸', value: 0.86, pct: 29 },
      { label: '油', value: 0.72, pct: 24 },
      { label: '清淡', value: 0.58, pct: 20 }
    ],
    stalls: [
      { name: '陈超凡麻辣烫', canteen: '一食堂', checkins: 1860, rating: 4.6, price: 15 },
      { name: '瓦香鸡', canteen: '二食堂', checkins: 1720, rating: 4.5, price: 15 },
      { name: '生烫牛肉米线', canteen: '一食堂', checkins: 1540, rating: 4.7, price: 15 },
      { name: '红石榴餐厅', canteen: '二食堂二楼', checkins: 1310, rating: 4.8, price: 20 },
      { name: '猪肚鸡', canteen: '三食堂', checkins: 1180, rating: 4.6, price: 18 },
      { name: '地锅鸡', canteen: '二食堂', checkins: 960, rating: 4.5, price: 22 },
      { name: '喜茶', canteen: '三食堂', checkins: 890, rating: 4.4, price: 22 },
      { name: '鸭血粉丝汤', canteen: '二食堂', checkins: 760, rating: 4.3, price: 12 }
    ],
    heat: {
      days: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
      slots: ['早餐', '午餐', '晚餐', '夜宵'],
      values: [
        [420, 3120, 2680, 360],
        [450, 3260, 2740, 410],
        [430, 3180, 2810, 390],
        [460, 3320, 2900, 430],
        [520, 3510, 3050, 620],
        [380, 2860, 2600, 780],
        [360, 2740, 2480, 690]
      ]
    }
  };

  const SchoolStats = {
    source: 'mock',
    // 后续接入服务端时，把 get() 换成 GET /api/school/stats 的结果即可
    get: function () {
      return SCHOOL_STATS;
    },
    fetch: function () {
      return Promise.resolve(SCHOOL_STATS);
    }
  };

  function schoolRankRows() {
    const rows = SCHOOL_STATS.stalls.slice();
    let max = 1;
    rows.forEach(function (r) {
      if (r.checkins > max) max = r.checkins;
    });
    return rows
      .sort(function (a, b) {
        return b.checkins - a.checkins;
      })
      .map(function (r) {
        return {
          name: r.name,
          sub: r.canteen,
          short: r.name,
          n: r.checkins,
          avgRating: r.rating,
          avgPrice: r.price,
          score: r.checkins,
          pct: Math.round((r.checkins / max) * 100)
        };
      });
  }

  /* ---------------- 用户设置（双端共用） ---------------- */
  const SETTINGS_KEY = 'tdgf.settings.v1';

  function readSettings() {
    const base = { notify: true, openCheckin: true };
    try {
      const raw = global.localStorage && global.localStorage.getItem(SETTINGS_KEY);
      if (!raw) return base;
      const saved = JSON.parse(raw);
      return {
        notify: saved.notify !== false,
        openCheckin: saved.openCheckin !== false
      };
    } catch (e) {
      return base;
    }
  }

  function saveSettings(patch) {
    const next = Object.assign(readSettings(), patch);
    try {
      if (global.localStorage) {
        global.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      }
    } catch (e) {}
    return next;
  }

  const Settings = { get: readSettings, set: saveSettings };

  global.TDGF = {
    CANTEENS: CANTEENS,
    DISHES: DISHES,
    POSTS: POSTS,
    PostStore: PostStore,
    USER: USER,
    foodArt: foodArt,
    canteenOf: canteenOf,
    dishOf: dishOf,
    stallOfRecord: stallOfRecord,
    fmtStamp: fmtStamp,
    starsHTML: starsHTML,
    dayKey: dayKey,
    weekLabel: WEEK_CN,
    Store: {
      read: readRecords,
      write: writeRecords,
      add: addRecord,
      remove: removeRecord,
      reset: resetRecords
    },
    computeStats: computeStats,
    hotDishes: hotDishes,
    activeUsers: activeUsers,
    SchoolStats: SchoolStats,
    schoolRankRows: schoolRankRows,
    Settings: Settings
  };
})(window);
