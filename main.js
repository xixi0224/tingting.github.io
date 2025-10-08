// 一、Canvas画布初始化：创建游戏绘图区域
// 1. 获取页面中唯一的canvas元素（游戏的核心绘图容器）
const canvas = document.querySelector('canvas');
// 2. 获取2D绘图上下文（ctx是Canvas API的核心对象，所有绘图操作都依赖它）
const ctx = canvas.getContext('2d');
// 3. 设置canvas宽高为浏览器窗口宽高，确保游戏全屏显示
const width = canvas.width = window.innerWidth;
const height = canvas.height = window.innerHeight;

// 二、页面元素与游戏数据关联：绑定得分和剩余弹球显示
// 1. 获取HTML中显示“剩余弹球数”的span元素（用于实时更新数据）
const remainingElement = document.getElementById('remaining');
// 2. 获取HTML中显示“当前得分”的span元素（用于实时更新数据）
const scoreElement = document.getElementById('score');
// 3. 定义剩余弹球数变量（初始为0，后续初始化弹球时累加）
let remainingBalls = 0;
// 4. 定义得分变量（初始为0，吃掉弹球时累加）
let score = 0;

// 三、工具函数：提供随机数据生成能力（支撑游戏元素的随机性）
// 1. 生成[min, max)范围内的随机整数（用于弹球位置、速度、大小）
function random(min, max) {
  // Math.random()生成[0,1)随机数，乘以范围差后取整，确保结果在目标区间
  return Math.floor(Math.random() * (max - min)) + min;
}

// 2. 生成随机RGB颜色值（用于弹球的随机颜色）
function randomColor() {
  // 调用random函数生成红、绿、蓝三通道的随机值（0-255），拼接为RGB格式
  return `rgb(${random(0, 255)}, ${random(0, 255)}, ${random(0, 255)})`;
}

// 四、基础形状构造函数：封装弹球和恶魔圈的共同属性（面向对象继承基础）
// 作用：提取两个游戏元素的通用属性，减少代码冗余
function Shape(x, y, velX, velY, exists) {
  this.x = x; // 元素的x轴坐标（水平位置）
  this.y = y; // 元素的y轴坐标（垂直位置）
  this.velX = velX; // 元素x轴方向的速度（正负表示方向）
  this.velY = velY; // 元素y轴方向的速度（正负表示方向）
  this.exists = exists; // 元素是否“存在”（弹球被吃掉后设为false，不再显示）
}


// 五、弹球构造函数：继承Shape，添加弹球特有属性与方法
// 1. 定义Ball构造函数，通过call()继承Shape的属性
function Ball(x, y, velX, velY, exists, color, size) {
  Shape.call(this, x, y, velX, velY, exists); // 调用父类构造函数，传递通用属性
  this.color = color; 
  this.size = size; 
}
// 2. 设置原型链，实现Ball对Shape的原型继承（确保能调用Shape原型上的方法）
Ball.prototype = Object.create(Shape.prototype);
// 3. 修复构造函数指向（避免后续判断实例类型时出错）
Ball.prototype.constructor = Ball;

// 4. 弹球方法1：绘制弹球（将弹球渲染到canvas上）
Ball.prototype.draw = function() {
  ctx.beginPath(); // 开启新路径（避免与其他图形的路径混淆，防止绘制异常）
  ctx.fillStyle = this.color; // 设置填充颜色为弹球自身的color属性
  // 绘制圆形（圆心x, 圆心y, 半径, 起始角度, 结束角度）
  ctx.arc(this.x, this.y, this.size, 0, 2 * Math.PI);
  ctx.fill(); // 填充圆形，使弹球成为实心图形
};

// 5. 弹球方法2：更新弹球位置（实现弹球移动和边界反弹）
Ball.prototype.update = function() {
  // 边界检测：当弹球右边缘超出canvas宽度时，x方向速度反向（向左反弹）
  if (this.x + this.size >= width) this.velX = -this.velX;
  // 边界检测：当弹球左边缘超出canvas左边界时，x方向速度反向（向右反弹）
  if (this.x - this.size <= 0) this.velX = -this.velX;
  // 边界检测：当弹球下边缘超出canvas高度时，y方向速度反向（向上反弹）
  if (this.y + this.size >= height) this.velY = -this.velY;
  // 边界检测：当弹球上边缘超出canvas上边界时，y方向速度反向（向下反弹）
  if (this.y - this.size <= 0) this.velY = -this.velY;

  // 根据速度更新弹球位置：每帧在x/y方向移动velX/velY的距离
  this.x += this.velX;
  this.y += this.velY;
};

// 6. 弹球方法3：弹球间碰撞检测（实现弹球碰撞后变色效果）
Ball.prototype.collisionDetect = function() {
  // 遍历所有弹球，与当前弹球进行碰撞判断
  for (let j = 0; j < balls.length; j++) {
    // 排除当前弹球自身，且只检测“存在”的弹球
    if (this !== balls[j] && balls[j].exists) {
      // 计算两个弹球圆心在x轴的距离差
      const dx = this.x - balls[j].x;
      // 计算两个弹球圆心在y轴的距离差
      const dy = this.y - balls[j].y;
      // 用勾股定理计算两个弹球圆心的直线距离
      const distance = Math.sqrt(dx * dx + dy * dy);

      // 碰撞判断：当直线距离小于两球半径之和时，说明发生碰撞
      if (distance < this.size + balls[j].size) {
        // 碰撞后，两个弹球都随机更换颜色
        this.color = balls[j].color = randomColor();
      }
    }
  }
};

// 六、恶魔圈构造函数：继承Shape，添加恶魔圈特有属性与方法（玩家控制对象）
// 1. 定义EvilCircle构造函数，通过call()继承Shape的属性
function EvilCircle(x, y) {
  // 调用父类构造函数：x/y为初始坐标，velX/velY固定为20（移动速度），exists固定为true（始终存在）
  Shape.call(this, x, y, 20, 20, true);
  this.color = 'white'; // 恶魔圈特有：固定白色（与弹球区分）
  this.size = 15; // 恶魔圈特有：固定半径15（碰撞范围）
}
// 2. 设置原型链，实现EvilCircle对Shape的原型继承
EvilCircle.prototype = Object.create(Shape.prototype);
// 3. 修复构造函数指向
EvilCircle.prototype.constructor = EvilCircle;

// 4. 恶魔圈方法1：绘制恶魔圈（空心白色圆形，与实心弹球区分）
EvilCircle.prototype.draw = function() {
  ctx.beginPath(); // 开启新路径
  ctx.strokeStyle = this.color; // 设置轮廓颜色为白色
  ctx.lineWidth = 3; // 设置轮廓宽度为3px（确保空心圈清晰可见）
  // 绘制圆形（参数与弹球一致，圆心为恶魔圈的x/y坐标）
  ctx.arc(this.x, this.y, this.size, 0, 2 * Math.PI);
  ctx.stroke(); // 绘制轮廓（不填充），使恶魔圈成为空心图形
};

// 5. 恶魔圈方法2：边界检测（防止恶魔圈超出canvas范围）
EvilCircle.prototype.checkBounds = function() {
  // 右边界检测：超出时将x坐标设为“canvas宽度 - 恶魔圈半径”（贴紧右边界）
  if (this.x + this.size >= width) this.x = width - this.size;
  // 左边界检测：超出时将x坐标设为“恶魔圈半径”（贴紧左边界）
  if (this.x - this.size <= 0) this.x = this.size;
  // 下边界检测：超出时将y坐标设为“canvas高度 - 恶魔圈半径”（贴紧下边界）
  if (this.y + this.size >= height) this.y = height - this.size;
  // 上边界检测：超出时将y坐标设为“恶魔圈半径”（贴紧上边界）
  if (this.y - this.size <= 0) this.y = this.size;
};

// 6. 恶魔圈方法3：键盘控制（支持WASD和方向键移动）
EvilCircle.prototype.setControls = function() {
  // 给窗口绑定键盘按下事件（监听玩家按键）
  window.addEventListener('keydown', (e) => {
    switch(e.key) {
      case 'w': 
      case 'ArrowUp': 
        this.y -= this.velY; // y坐标减少（向上移动）
        break;
      case 's': 
      case 'ArrowDown':
        this.y += this.velY; // y坐标增加（向下移动）
        break;
      case 'a': 
      case 'ArrowLeft': 
        this.x -= this.velX; // x坐标减少（向左移动）
        break;
      case 'd': 
      case 'ArrowRight': 
        this.x += this.velX; // x坐标增加（向右移动）
        break;
    }
  });
};

// 7. 恶魔圈方法4：碰撞检测（吃掉弹球并更新得分和剩余数量）
EvilCircle.prototype.collisionDetect = function() {
  // 遍历所有弹球，判断是否与恶魔圈碰撞
  for (let i = 0; i < balls.length; i++) {
    // 只检测“存在”的弹球
    if (balls[i].exists) {
      // 计算恶魔圈与弹球的圆心距离（逻辑同弹球间碰撞检测）
      const dx = this.x - balls[i].x;
      const dy = this.y - balls[i].y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // 碰撞判断：距离小于恶魔圈半径+弹球半径时，说明吃掉弹球
      if (distance < this.size + balls[i].size) {
        balls[i].exists = false; // 将弹球设为“不存在”（后续不再绘制）
        remainingBalls--; // 剩余弹球数减1
        remainingElement.textContent = remainingBalls; // 实时更新页面显示

        // 得分逻辑：每吃掉一个弹球加10分
        score += 10;
        scoreElement.textContent = score; // 实时更新页面得分显示
      }
    }
  }
};

// 七、游戏初始化：生成弹球和恶魔圈
// 1. 定义弹球数组（存储所有弹球实例）
let balls = [];
// 2. 循环生成25个弹球（控制游戏初始难度）
while (balls.length < 25) {
  const size = random(10, 20); // 随机生成弹球半径（10-20px）
  // 创建弹球实例并添加到数组中
  balls.push(new Ball(
    random(size, width - size), // x坐标：避免弹球初始位置超出边界（左边留size，右边留size）
    random(size, height - size), // y坐标：同理，避免超出上下边界
    random(-7, 7), // x方向速度：-7到7（正负表示方向，数值表示速度大小）
    random(-7, 7), // y方向速度：同理
    true, // 初始状态为“存在”
    randomColor(), // 随机颜色
    size // 半径（上面生成的随机值）
  ));
  remainingBalls++; // 每生成一个弹球，剩余弹球数加1
}
// 3. 初始化页面显示：将初始剩余弹球数和得分渲染到HTML
remainingElement.textContent = remainingBalls;
scoreElement.textContent = score;

// 4. 创建恶魔圈实例：初始位置在canvas中心（width/2, height/2）
const evilCircle = new EvilCircle(width / 2, height / 2);
// 5. 为恶魔圈绑定键盘控制（让玩家可以操作）
evilCircle.setControls();

// 八、游戏循环：实现动态渲染（核心动画逻辑）
function loop() {
  // 1. 绘制半透明黑色背景：覆盖上一帧画面，实现“轨迹模糊”效果（提升动态感）
  // rgba(0,0,0,0.25)：黑色，透明度0.25，每次覆盖不完全清除，保留轻微轨迹
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  // 绘制全屏矩形（覆盖整个canvas）
  ctx.fillRect(0, 0, width, height);

  // 2. 遍历所有弹球：只处理“存在”的弹球
  balls.forEach(ball => {
    if (ball.exists) {
      ball.draw(); // 绘制弹球（渲染到canvas）
      ball.update(); // 更新弹球位置（实现移动和反弹）
      ball.collisionDetect(); // 检测弹球间碰撞（实现变色）
    }
  });

  // 3. 处理恶魔圈：每帧执行绘制、边界检测、碰撞检测
  evilCircle.draw(); // 绘制恶魔圈
  evilCircle.checkBounds(); // 检测边界（防止超出屏幕）
  evilCircle.collisionDetect(); // 检测与弹球碰撞（实现吃球得分）

  // 4. 递归调用loop函数：通过浏览器的requestAnimationFrame实现60fps的平滑动画
  // 该方法会根据浏览器刷新率自动调整调用时机，避免卡顿
  requestAnimationFrame(loop);
}

// 5. 启动游戏循环：调用loop函数，开始游戏
loop();