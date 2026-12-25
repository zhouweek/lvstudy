import type { Lesson } from './types';

// Original foundation exercises follow the named unit. Textbook questions are not reproduced.
export function mathTask(lesson: Lesson, index: number) {
  const title = lesson.title;
  const n = 2 + (index % 4);
  const task = (prompt: string, answer: string, others: string[], explanation: string) => ({
    prompt,
    answer,
    others,
    explanation,
  });
  const numeric = (prompt: string, answer: number, explanation: string) =>
    task(prompt, String(answer), [answer + 1, answer + 2, answer + 3].map(String), explanation);
  if (/1～5数/.test(title))
    return numeric(
      `桌上有 ${1 + (index % 3)} 个贝壳，又放上 1 个，现在有几个？`,
      2 + (index % 3),
      `把 1 加到原来的数量上，一共 ${2 + (index % 3)} 个。`,
    );
  if (/6～10数/.test(title))
    return numeric(
      `篮里有 6 个苹果，又放进 ${1 + (index % 4)} 个，现在有几个？`,
      7 + (index % 4),
      `6 + ${1 + (index % 4)} = ${7 + (index % 4)}。`,
    );
  if (/百分数|扇形/.test(title))
    return numeric(
      `全班有 20 人，其中 ${n * 2} 人参加合唱队，参加人数占全班的百分之几？（填写百分号前的数）`,
      n * 10,
      `${n * 2} ÷ 20 × 100% = ${n * 10}%。`,
    );
  if (/比例尺/.test(title))
    return numeric(
      `比例尺为 1∶1000，图上距离 ${n} 厘米，实际距离是多少米？`,
      n * 10,
      `${n} × 1000 = ${n * 1000} 厘米 = ${n * 10} 米。`,
    );
  if (/比例|——比$|黄金比/.test(title))
    return numeric(
      `果汁与水的体积比为 1∶3，放入 ${n} 杯果汁，需要多少杯水？`,
      n * 3,
      `水的杯数是果汁的 3 倍：${n} × 3 = ${n * 3}。`,
    );
  if (/圆柱|圆锥|截面/.test(title))
    return numeric(
      `圆柱的底面积为 ${n * 3} 平方厘米，高为 4 厘米，体积是多少立方厘米？`,
      n * 12,
      `圆柱体积 = 底面积 × 高 = ${n * 3} × 4 = ${n * 12}。`,
    );
  if (/长方体|正方体/.test(title))
    return numeric(
      `长方体盒子长 ${n} 厘米、宽 3 厘米、高 2 厘米，体积是多少立方厘米？`,
      n * 6,
      `长方体体积 = 长 × 宽 × 高 = ${n} × 3 × 2 = ${n * 6}。`,
    );
  if (/——圆$/.test(title))
    return numeric(
      `圆的半径为 ${n} 厘米，它的直径是多少厘米？`,
      n * 2,
      `直径是半径的 2 倍：${n} × 2 = ${n * 2}。`,
    );
  if (/分数乘法/.test(title))
    return task(
      `把一张纸的 1/${n} 取一半，是整张纸的几分之几？`,
      `1/${n * 2}`,
      [`1/${n}`, `2/${n}`, `1/${n + 1}`],
      `1/${n} × 1/2 = 1/${n * 2}。`,
    );
  if (/分数除法/.test(title))
    return task(
      `把半张纸平均分成 ${n} 份，每份是整张纸的几分之几？`,
      `1/${n * 2}`,
      [`1/${n}`, `2/${n}`, `1/${n + 1}`],
      `1/2 ÷ ${n} = 1/${n * 2}。`,
    );
  if (/分数加减/.test(title))
    return task(
      `1/${n + 3} + 2/${n + 3} 等于多少？（分母保持不变）`,
      `3/${n + 3}`,
      [`3/${2 * (n + 3)}`, `1/${n + 3}`, `2/${n + 3}`],
      `同分母分数相加，分母不变，分子相加：1 + 2 = 3。`,
    );
  if (/分数/.test(title))
    return task(
      `把一块蛋糕平均分成 ${n + 2} 份，取 1 份，是这块蛋糕的几分之几？`,
      `1/${n + 2}`,
      [`1/${n + 1}`, `2/${n + 2}`, `1/${n + 3}`],
      `分母表示平均分成的份数，分子表示取出的份数。`,
    );
  if (/小数乘法/.test(title))
    return task(
      `每支铅笔 0.5 元，买 ${n} 支要多少元？`,
      String(n * 0.5),
      [String(n), String(n + 0.5), '0.5'],
      `0.5 × ${n} = ${n * 0.5} 元。`,
    );
  if (/小数加减/.test(title))
    return task(
      `${n}.2 + 0.3 等于多少？`,
      `${n}.5`,
      [`${n}.6`, `${n + 1}.5`, `${n}.23`],
      `小数点对齐，同一数位相加：${n}.2 + 0.3 = ${n}.5。`,
    );
  if (/小数/.test(title))
    return task(
      `把 1 米平均分成 10 份，其中 ${n} 份用小数表示是多少米？`,
      `0.${n}`,
      [`${n}.0`, `0.0${n}`, `1.${n}`],
      `每份是 0.1 米，${n} 份是 0.${n} 米。`,
    );
  if (/负数/.test(title))
    return task(
      `温度计显示零下 ${n} 摄氏度，应该记作什么？`,
      `−${n}℃`,
      [`${n}℃`, '0℃', `${n + 1}℃`],
      `零下的温度用负数表示：−${n}℃。`,
    );
  if (/字母|数量关系/.test(title))
    return task(
      `每本书 a 元，买 ${n} 本书，一共多少元？`,
      `${n}a`,
      [`a + ${n}`, `a − ${n}`, `a ÷ ${n}`],
      `总价 = 单价 × 数量，a × ${n} 写作 ${n}a。`,
    );
  if (/运算律/.test(title))
    return numeric(
      `${n} × 7 + ${n} × 3 等于多少？`,
      n * 10,
      `用乘法分配律：${n} × (7 + 3) = ${n * 10}。`,
    );
  if (/可能性/.test(title))
    return task(
      `袋里只有 ${n} 个红球，任意摸出一个球，结果会怎样？`,
      '一定是红球',
      ['可能是蓝球', '一定是蓝球', '不可能是红球'],
      '袋子里只有红球，所以摸到的一定是红球。',
    );
  if (/平均数/.test(title))
    return numeric(
      `三天分别读书 ${n}、${n + 2}、${n + 4} 页，平均每天读多少页？`,
      n + 2,
      `总页数除以天数：(${n} + ${n + 2} + ${n + 4}) ÷ 3 = ${n + 2}。`,
    );
  if (/统计|数据|比赛活动/.test(title))
    return numeric(
      `记录本显示：周一回收 ${n} 个瓶子，周二 ${n + 2} 个，周三 ${n + 1} 个。最多的一天回收了几个？`,
      n + 2,
      `比较三个数据，最大的是周二的 ${n + 2} 个。`,
    );
  if (/三角形|多边形|密铺|平面图形/.test(title))
    return task(
      '哪一种平面图形有三条边？',
      '三角形',
      ['圆形', '正方形', '长方形'],
      '三角形有三条边、三个角。',
    );
  if (/面积/.test(title))
    return numeric(
      `长方形长 ${n + 3} 米，宽 2 米，面积是多少平方米？`,
      (n + 3) * 2,
      `面积 = 长 × 宽 = ${n + 3} × 2 = ${(n + 3) * 2} 平方米。`,
    );
  if (/周长/.test(title))
    return numeric(
      `正方形边长为 ${n} 厘米，周长是多少厘米？`,
      n * 4,
      `正方形有四条相等的边，周长 = ${n} × 4 = ${n * 4} 厘米。`,
    );
  if (/立体图形|观察物体/.test(title))
    return task(
      '哪一种立体图形的六个面都是相同的正方形？',
      '正方体',
      ['圆柱', '圆锥', '球'],
      '正方体有六个面，每个面都是相同的正方形。',
    );
  if (/线与角|相交|平行|交通中的线/.test(title))
    return task(
      '在同一平面内，两条直线无论怎样延长都不相交，它们是什么关系？',
      '平行',
      ['垂直', '相交', '重合'],
      '同一平面内不相交的两条直线互相平行。',
    );
  if (/运动|运动现象/.test(title))
    return task(
      '电梯上下运行，属于哪种运动？',
      '平移',
      ['旋转', '翻折', '放大'],
      '电梯沿直线移动，形状和方向不变，是平移。',
    );
  if (/方向|位置|宝藏/.test(title))
    return task(
      '面向北方时，右手边是什么方向？',
      '东',
      ['南', '西', '北'],
      '面北时，左西右东，后方是南。',
    );
  if (/年、月、日|时间与生活/.test(title))
    return numeric(
      `上午 ${n + 7} 点开始阅读，读了 1 小时，结束时是几点？`,
      n + 8,
      `结束时间 = 开始时间 + 经过时间 = ${n + 7} + 1 = ${n + 8} 点。`,
    );
  if (/毫米|分米|千米|测量|度量衡|厚/.test(title))
    return numeric(
      `${n} 分米等于多少厘米？`,
      n * 10,
      `1 分米 = 10 厘米，${n} 分米 = ${n * 10} 厘米。`,
    );
  if (/余数/.test(title))
    return numeric(
      `${n * 3 + 1} 个苹果，每袋装 3 个，装满 ${n} 袋后还剩几个？`,
      1,
      `${n * 3 + 1} ÷ 3 = ${n} …… 1，余数是 1，小于除数 3。`,
    );
  if (/除以|除法/.test(title))
    return numeric(`${n * 24} ÷ 4 等于多少？`, n * 6, `用乘法检查：${n * 6} × 4 = ${n * 24}。`);
  if (/乘一位|乘两位|两位数乘/.test(title)) {
    const first = /三位数/.test(title) ? 100 + n : /两位数乘/.test(title) ? 10 + n : 20 + n;
    const second = /乘两位|两位数乘/.test(title) ? 12 : 3;
    return numeric(
      `${first} × ${second} 等于多少？`,
      first * second,
      `把乘数按数位拆分计算，${first} × ${second} = ${first * second}。`,
    );
  }
  if (/万以上|大数|1亿/.test(title))
    return numeric(
      `数字 ${n}0000 中，${n} 在万位上，表示几个万？`,
      n,
      `万位上的 ${n} 表示 ${n} 个万。`,
    );
  if (/万以内/.test(title))
    return numeric(
      `数字 ${n}324 中，${n} 在千位上，表示几个千？`,
      n,
      `千位上的 ${n} 表示 ${n} 个千。`,
    );
  if (/100以内数/.test(title))
    return numeric(
      `${n} 个十和 3 个一组成的数是多少？`,
      n * 10 + 3,
      `${n} 个十是 ${n * 10}，再加 3 得 ${n * 10 + 3}。`,
    );
  if (/11～20|20以内的进位/.test(title))
    return numeric(`9 + ${n} 等于多少？`, 9 + n, `先凑十，再加剩下的数，9 + ${n} = ${9 + n}。`);
  if (/20以内的退位/.test(title))
    return numeric(`12 − ${n + 2} 等于多少？`, 10 - n, `从 12 中减去 ${n + 2}，得 ${10 - n}。`);
  if (/分类/.test(title))
    return task(
      '苹果、香蕉、梨属于同一类，下面哪个也属于这一类？',
      '桃子',
      ['铅笔', '杯子', '帽子'],
      '苹果、香蕉、梨和桃子都是水果。',
    );
  if (/搭配|排列|枚举/.test(title))
    return numeric(
      `有 ${n} 件上衣和 2 条裤子，每次各选一件，共有多少种搭配？`,
      n * 2,
      `每件上衣可配两条裤子，${n} × 2 = ${n * 2}。`,
    );
  if (/植树/.test(title))
    return numeric(
      `一条小路两端都种树，每隔 2 米种一棵，路长 ${n * 2} 米，一共种几棵？`,
      n + 1,
      `有 ${n} 个间隔，两端都种树，树的棵数比间隔数多 1。`,
    );
  if (/等量代换/.test(title))
    return numeric(
      `一个大盒能装 ${n} 个小盒，每个小盒装 2 支笔，大盒共装多少支笔？`,
      n * 2,
      `用小盒替换大盒：${n} × 2 = ${n * 2}。`,
    );
  if (/混合运算/.test(title))
    return numeric(
      `3 + ${n} × 2 等于多少？`,
      3 + n * 2,
      `先算乘法再算加法，3 + ${n * 2} = ${3 + n * 2}。`,
    );
  // Activities and general review use grade-appropriate number operations.
  const scale =
    lesson.grade <= 1
      ? 1
      : lesson.grade === 2 && /多位数/.test(title)
        ? 100
        : lesson.grade <= 2
          ? 10
          : 100;
  return numeric(
    `小岛图书角原有 ${n * scale} 本书，又收到 ${2 * scale} 本，一共有多少本？`,
    (n + 2) * scale,
    `${n * scale} + ${2 * scale} = ${(n + 2) * scale} 本。`,
  );
}
