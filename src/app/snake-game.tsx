'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

// 游戏常量
const GRID_SIZE = 20;
const CELL_SIZE = 20;
const INITIAL_SPEED = 150; // 毫秒
const MIN_SPEED = 50; // 最小间隔时间

// 方向类型
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

// 位置类型
type Position = {
  x: number;
  y: number;
};

export default function SnakeGame() {
  // 游戏状态
  const [snake, setSnake] = useState<Position[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Position>({ x: 5, y: 5 });
  const [direction, setDirection] = useState<Direction>('RIGHT');
  const [gameOver, setGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [score, setScore] = useState(0);
  const [speed, setSpeed] = useState(INITIAL_SPEED);
  
  // 使用ref来在回调中访问当前状态，而不是依赖闭包中的旧值
  const directionRef = useRef<Direction>(direction);
  const gameOverRef = useRef(false);
  const isPausedRef = useRef(isPaused);

  // 生成食物位置
  const generateFood = useCallback((): Position => {
    let newFood: Position;
    do {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // 确保食物不在蛇身上
    } while (snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
    
    return newFood;
  }, [snake]);

  // 初始化食物
  useEffect(() => {
    setFood(generateFood());
  }, [generateFood]);

  // 处理键盘输入
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 防止方向键滚动页面
      if(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(e.key)) {
        e.preventDefault();
      }
      
      // 更新方向，但不允许反向移动
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
          if (directionRef.current !== 'DOWN') {
            directionRef.current = 'UP';
            setDirection('UP');
          }
          break;
        case 'ArrowDown':
        case 's':
          if (directionRef.current !== 'UP') {
            directionRef.current = 'DOWN';
            setDirection('DOWN');
          }
          break;
        case 'ArrowLeft':
        case 'a':
          if (directionRef.current !== 'RIGHT') {
            directionRef.current = 'LEFT';
            setDirection('LEFT');
          }
          break;
        case 'ArrowRight':
        case 'd':
          if (directionRef.current !== 'LEFT') {
            directionRef.current = 'RIGHT';
            setDirection('RIGHT');
          }
          break;
        case ' ':
          // 空格键暂停/继续
          togglePause();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // 更新ref以保持同步
  useEffect(() => {
    directionRef.current = direction;
    gameOverRef.current = gameOver;
    isPausedRef.current = isPaused;
  }, [direction, gameOver, isPaused]);

  // 移动蛇
  const moveSnake = useCallback(() => {
    if (gameOverRef.current || isPausedRef.current) return;

    setSnake(prevSnake => {
      const head = { ...prevSnake[0] };

      // 根据方向移动头部
      switch (directionRef.current) {
        case 'UP':
          head.y -= 1;
          break;
        case 'DOWN':
          head.y += 1;
          break;
        case 'LEFT':
          head.x -= 1;
          break;
        case 'RIGHT':
          head.x += 1;
          break;
      }

      // 检查边界碰撞
      if (
        head.x < 0 || 
        head.x >= GRID_SIZE || 
        head.y < 0 || 
        head.y >= GRID_SIZE
      ) {
        setGameOver(true);
        gameOverRef.current = true;
        return prevSnake;
      }

      // 检查自身碰撞
      if (prevSnake.some(segment => segment.x === head.x && segment.y === head.y)) {
        setGameOver(true);
        gameOverRef.current = true;
        return prevSnake;
      }

      const newSnake = [head, ...prevSnake];
      
      // 检查是否吃到食物
      if (head.x === food.x && head.y === food.y) {
        // 吃到食物，生成新食物
        setFood(generateFood());
        setScore(prev => prev + 10);
        
        // 增加速度，但不超过最小值
        if (speed > MIN_SPEED) {
          setSpeed(prev => Math.max(MIN_SPEED, prev - 5));
        }
      } else {
        // 没吃到食物，移除尾部
        newSnake.pop();
      }

      return newSnake;
    });
  }, [food, generateFood, speed]);

  // 游戏循环
  useEffect(() => {
    if (gameOver) return;

    const gameInterval = setInterval(moveSnake, speed);
    return () => clearInterval(gameInterval);
  }, [moveSnake, speed, gameOver]);

  // 暂停/继续游戏
  const togglePause = () => {
    setIsPaused(prev => !prev);
  };

  // 重新开始游戏
  const resetGame = () => {
    setSnake([{ x: 10, y: 10 }]);
    setFood(generateFood());
    setDirection('RIGHT');
    directionRef.current = 'RIGHT';
    setGameOver(false);
    setIsPaused(false);
    setScore(0);
    setSpeed(INITIAL_SPEED);
  };

  // 渲染游戏网格
  const renderGrid = () => {
    const grid = [];
    
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const isSnake = snake.some(segment => segment.x === x && segment.y === y);
        const isHead = snake[0]?.x === x && snake[0]?.y === y;
        const isFood = food.x === x && food.y === y;
        
        let cellClass = 'border border-gray-100 dark:border-gray-800 ';
        
        if (isHead) {
          cellClass += 'bg-green-600 dark:bg-green-400 '; // 蛇头
        } else if (isSnake) {
          cellClass += 'bg-green-500 dark:bg-green-500 '; // 蛇身
        } else if (isFood) {
          cellClass += 'bg-red-500 dark:bg-red-400 rounded-full '; // 食物
        } else {
          cellClass += 'bg-gray-100 dark:bg-gray-800 '; // 网格背景
        }
        
        grid.push(
          <div
            key={`${x}-${y}`}
            className={cellClass}
            style={{
              width: `${CELL_SIZE}px`,
              height: `${CELL_SIZE}px`,
            }}
          />
        );
      }
    }
    
    return grid;
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="w-full max-w-2xl bg-white dark:bg-gray-700 rounded-2xl shadow-2xl p-4 sm:p-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-center text-gray-800 dark:text-white mb-2">贪吃蛇</h1>
        
        <div className="flex flex-col sm:flex-row justify-between items-center mb-4 gap-2">
          <div className="text-lg font-semibold text-gray-700 dark:text-gray-200">
            分数: <span className="text-indigo-600 dark:text-indigo-400">{score}</span>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={togglePause}
              className="px-3 py-2 sm:px-4 sm:py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm sm:text-base"
            >
              {isPaused ? '继续' : '暂停'}
            </button>
            <button
              onClick={resetGame}
              className="px-3 py-2 sm:px-4 sm:py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm sm:text-base"
            >
              重新开始
            </button>
          </div>
        </div>
        
        {/* 游戏网格 - 响应式大小 */}
        <div className="flex justify-center">
          <div 
            className="grid border-4 border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-800"
            style={{
              gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
              aspectRatio: '1/1',
              maxWidth: '90vw',
              maxHeight: '60vh',
              width: '100%',
            }}
          >
            {renderGrid()}
          </div>
        </div>
        
        {/* 控制说明 */}
        <div className="mt-4 text-center text-gray-600 dark:text-gray-300 text-sm">
          <p className="mb-1 sm:mb-2">使用方向键或WASD控制</p>
          <p>空格键暂停/继续</p>
        </div>
        
        {/* 移动端控制按钮 - 更大的触摸区域 */}
        <div className="mt-4 sm:mt-6 grid grid-cols-3 gap-3 max-w-[240px] sm:max-w-[300px] mx-auto">
          <div></div>
          <button
            onTouchStart={(e) => {
              e.preventDefault();
              if (directionRef.current !== 'DOWN') {
                directionRef.current = 'UP';
                setDirection('UP');
              }
            }}
            onClick={() => {
              if (directionRef.current !== 'DOWN') {
                directionRef.current = 'UP';
                setDirection('UP');
              }
            }}
            className="p-4 sm:p-6 bg-gray-200 dark:bg-gray-600 rounded-lg text-center text-xl sm:text-2xl active:bg-gray-300 dark:active:bg-gray-500"
            aria-label="向上"
          >
            ↑
          </button>
          <div></div>
          
          <button
            onTouchStart={(e) => {
              e.preventDefault();
              if (directionRef.current !== 'RIGHT') {
                directionRef.current = 'LEFT';
                setDirection('LEFT');
              }
            }}
            onClick={() => {
              if (directionRef.current !== 'RIGHT') {
                directionRef.current = 'LEFT';
                setDirection('LEFT');
              }
            }}
            className="p-4 sm:p-6 bg-gray-200 dark:bg-gray-600 rounded-lg text-center text-xl sm:text-2xl active:bg-gray-300 dark:active:bg-gray-500"
            aria-label="向左"
          >
            ←
          </button>
          <button
            onTouchStart={(e) => {
              e.preventDefault();
              if (directionRef.current !== 'UP') {
                directionRef.current = 'DOWN';
                setDirection('DOWN');
              }
            }}
            onClick={() => {
              if (directionRef.current !== 'UP') {
                directionRef.current = 'DOWN';
                setDirection('DOWN');
              }
            }}
            className="p-4 sm:p-6 bg-gray-200 dark:bg-gray-600 rounded-lg text-center text-xl sm:text-2xl active:bg-gray-300 dark:active:bg-gray-500"
            aria-label="向下"
          >
            ↓
          </button>
          <button
            onTouchStart={(e) => {
              e.preventDefault();
              if (directionRef.current !== 'LEFT') {
                directionRef.current = 'RIGHT';
                setDirection('RIGHT');
              }
            }}
            onClick={() => {
              if (directionRef.current !== 'LEFT') {
                directionRef.current = 'RIGHT';
                setDirection('RIGHT');
              }
            }}
            className="p-4 sm:p-6 bg-gray-200 dark:bg-gray-600 rounded-lg text-center text-xl sm:text-2xl active:bg-gray-300 dark:active:bg-gray-500"
            aria-label="向右"
          >
            →
          </button>
        </div>
        
        {/* 游戏结束覆盖层 */}
        {gameOver && (
          <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-10">
            <div className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-xl text-center max-w-sm w-full mx-4">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white mb-3 sm:mb-4">游戏结束!</h2>
              <p className="text-lg sm:text-xl text-gray-700 dark:text-gray-200 mb-4 sm:mb-6">得分: {score}</p>
              <button
                onClick={resetGame}
                className="px-4 py-2 sm:px-6 sm:py-3 bg-indigo-600 text-white rounded-lg text-base sm:text-lg hover:bg-indigo-700 transition-colors w-full max-w-[200px] mx-auto"
              >
                再玩一次
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}