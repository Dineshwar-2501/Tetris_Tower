import React, { useEffect, useRef, useState, useCallback } from 'react';
import Matter from 'matter-js';

// Game constants - UPDATED BASE WIDTH
const CANVAS_WIDTH = 500;
const CANVAS_HEIGHT = 600;
const BASE_WIDTH = 320; // Increased from 160 to 220
const BLOCK_SIZE = 15;
const FINISH_LINE_Y = 80;

// Tetris shapes with physics-friendly configurations
const SHAPES = {
  I: {
    blocks: [[-1.5, 0], [-0.5, 0], [0.5, 0], [1.5, 0]],
    color: 'from-cyan-400 to-cyan-600',
    border: 'border-cyan-300'
  },
  O: {
    blocks: [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]],
    color: 'from-yellow-400 to-yellow-600',
    border: 'border-yellow-300'
  },
  T: {
    blocks: [[0, -0.5], [-1, 0.5], [0, 0.5], [1, 0.5]],
    color: 'from-purple-400 to-purple-600',
    border: 'border-purple-300'
  },
  L: {
    blocks: [[-1, -1], [-1, 0], [-1, 1], [0, 1]],
    color: 'from-orange-400 to-orange-600',
    border: 'border-orange-300'
  },
  J: {
    blocks: [[1, -1], [1, 0], [1, 1], [0, 1]],
    color: 'from-blue-400 to-blue-600',
    border: 'border-blue-300'
  },
  S: {
    blocks: [[0, -0.5], [1, -0.5], [-1, 0.5], [0, 0.5]],
    color: 'from-green-400 to-green-600',
    border: 'border-green-300'
  },
  Z: {
    blocks: [[-1, -0.5], [0, -0.5], [0, 0.5], [1, 0.5]],
    color: 'from-red-400 to-red-600',
    border: 'border-red-300'
  }
};

const randomShape = () => {
  const keys = Object.keys(SHAPES);
  return keys[Math.floor(Math.random() * keys.length)];
};

const TowerPhysics = () => {
  // Game state
  const [lives, setLives] = useState(3);
  const [time, setTime] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [won, setWon] = useState(false);
  const [blocksFallen, setBlocksFallen] = useState(0);
  const [heartBreakAnimation, setHeartBreakAnimation] = useState(false); // NEW: Heart break animation
  const [renderShapes, setRenderShapes] = useState([]);
  const [isPaused, setIsPaused] = useState(false);
  
  // Refs
  const engineRef = useRef(null);
  const runnerRef = useRef(null);
  const currentShapeRef = useRef(null);
  const currentShapeNameRef = useRef(randomShape());
  const settledShapesRef = useRef([]);
  const gameActiveRef = useRef(true);
  const startTimeRef = useRef(Date.now());
  const sceneRef = useRef(null);
  const keysRef = useRef({});
  const voidSensorRef = useRef(null);
  const finishSensorRef = useRef(null);
  const baseRef = useRef(null);
  const landingCheckIntervalRef = useRef(null);

  // Initialize physics engine
  useEffect(() => {
    const engine = Matter.Engine.create();
    engine.gravity.y = 1.0; // UPDATED: Increased from 0.8 to 1.0 for normal Tetris speed
    engine.gravity.scale = 0.001;
    engineRef.current = engine;

    // Create runner
    const runner = Matter.Runner.create();
    runnerRef.current = runner;

    // Create ONLY the green base platform
    const baseCenterX = CANVAS_WIDTH / 2;
    const baseTop = CANVAS_HEIGHT - 35;
    const base = Matter.Bodies.rectangle(baseCenterX, baseTop + 5, BASE_WIDTH, 10, {
      isStatic: true,
      render: { visible: false },
      label: 'base'
    });
    baseRef.current = base;

    // Create void sensor (everything below the canvas)
    const voidSensor = Matter.Bodies.rectangle(CANVAS_WIDTH / 2, CANVAS_HEIGHT + 100, CANVAS_WIDTH * 3, 200, {
      isStatic: true,
      isSensor: true,
      render: { visible: false },
      label: 'void'
    });
    voidSensorRef.current = voidSensor;

    // Create LEFT SIDE void sensor - UPDATED: Smaller void (60 instead of 100)
    const leftSideVoidSensor = Matter.Bodies.rectangle(
      CANVAS_WIDTH / 2 - BASE_WIDTH / 2 - 30, // Adjusted position for smaller void
      CANVAS_HEIGHT / 2,
      60, // Reduced from 100 to 60
      CANVAS_HEIGHT,
      {
        isStatic: true,
        isSensor: true,
        render: { visible: false },
        label: 'sideVoid'
      }
    );

    // Create RIGHT SIDE void sensor - UPDATED: Smaller void (60 instead of 100)
    const rightSideVoidSensor = Matter.Bodies.rectangle(
      CANVAS_WIDTH / 2 + BASE_WIDTH / 2 + 30, // Adjusted position for smaller void
      CANVAS_HEIGHT / 2,
      60, // Reduced from 100 to 60
      CANVAS_HEIGHT,
      {
        isStatic: true,
        isSensor: true,
        render: { visible: false },
        label: 'sideVoid'
      }
    );

    // Create finish line sensor
    const finishSensor = Matter.Bodies.rectangle(CANVAS_WIDTH / 2, FINISH_LINE_Y, CANVAS_WIDTH, 20, {
      isStatic: true,
      isSensor: true,
      render: { visible: false },
      label: 'finish'
    });
    finishSensorRef.current = finishSensor;

    Matter.World.add(engine.world, [base, voidSensor, leftSideVoidSensor, rightSideVoidSensor, finishSensor]);

    // Collision detection
    Matter.Events.on(engine, 'collisionStart', (event) => {
      event.pairs.forEach((pair) => {
        const { bodyA, bodyB } = pair;

        // Check if a shape fell into bottom void
        if ((bodyA === voidSensor && bodyB.label === 'shape') ||
          (bodyB === voidSensor && bodyA.label === 'shape')) {
          const shape = bodyA === voidSensor ? bodyB : bodyA;
          handleShapeFellInVoid(shape);
        }

        // Check if a shape went to side void (left or right)
        if ((bodyA.label === 'sideVoid' && bodyB.label === 'shape') ||
          (bodyB.label === 'sideVoid' && bodyA.label === 'shape')) {
          const shape = bodyA.label === 'sideVoid' ? bodyB : bodyA;
          handleShapeFellInVoid(shape);
        }

        // Check if a shape reached finish line
        if ((bodyA === finishSensor && bodyB.label === 'shape') ||
          (bodyB === finishSensor && bodyA.label === 'shape')) {
          if (gameActiveRef.current) {
            handleWin();
          }
        }

        // Check if current shape landed on base or other shapes
        if (currentShapeRef.current &&
          ((bodyA === currentShapeRef.current && (bodyB.label === 'base' || bodyB.label === 'shape')) ||
            (bodyB === currentShapeRef.current && (bodyA.label === 'base' || bodyA.label === 'shape')))) {
          // Start checking for settlement
          if (!landingCheckIntervalRef.current) {
            landingCheckIntervalRef.current = setTimeout(() => {
              checkAndSettleShape();
            }, 500); // Give it 500ms to settle
          }
        }
      });
    });

    Matter.Runner.run(runner, engine);
    spawnNewShape();

    return () => {
      Matter.Runner.stop(runner);
      Matter.World.clear(engine.world);
      Matter.Engine.clear(engine);
      if (landingCheckIntervalRef.current) {
        clearTimeout(landingCheckIntervalRef.current);
      }
    };
  }, []);

  //esc
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsPaused(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  //pause
  useEffect(() => {
    if (engineRef.current) {
      if (isPaused) {
        Matter.Runner.stop(runnerRef.current);
      } else {
        Matter.Runner.run(runnerRef.current, engineRef.current);
      }
    }
  }, [isPaused]);

  // Timer
  useEffect(() => {
    if (!gameActiveRef.current) return;

    const timer = setInterval(() => {
      if (gameActiveRef.current) {
        setTime(((Date.now() - startTimeRef.current) / 1000).toFixed(1));
      }
    }, 100);

    return () => clearInterval(timer);
  }, []);

  // UPDATED: Really slow falling speed
  useEffect(() => {
    const interval = setInterval(() => {
      if (currentShapeRef.current && gameActiveRef.current) {
        // Apply really slow downward force
        const slowFallForce = 0.001; // UPDATED: Much slower falling
        Matter.Body.applyForce(currentShapeRef.current, currentShapeRef.current.position, { x: 0, y: slowFallForce });
  
        // Limit maximum falling speed for current shape
        if (currentShapeRef.current.velocity.y > 1.5) { // UPDATED: Slower max speed
          Matter.Body.setVelocity(currentShapeRef.current, {
            x: currentShapeRef.current.velocity.x,
            y: 1.5
          });
        }
      }
    }, 32); // UPDATED: Slower update rate
  
    return () => clearInterval(interval);
  }, []);
  
  // Keyboard controls - UPDATED: Really slow movement
  useEffect(() => {
    if (!gameActiveRef.current) return;
  
    const handleKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'd', 'w', 's', 'A', 'D', 'W', 'S', ' '].includes(e.key)) {
        e.preventDefault();
      }
  
      keysRef.current[e.key] = true;
  
      if (currentShapeRef.current) {
        const horizontalForce = 0.0001; // UPDATED: Made really slow
        const verticalForce = 0.0001;   // UPDATED: Made really slow
  
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          Matter.Body.applyForce(currentShapeRef.current, currentShapeRef.current.position, { x: -horizontalForce, y: 0 });
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          Matter.Body.applyForce(currentShapeRef.current, currentShapeRef.current.position, { x: horizontalForce, y: 0 });
        } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
          // Normal 90-degree rotation like Tetris
          rotateCurrentShape();
        } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
          Matter.Body.applyForce(currentShapeRef.current, currentShapeRef.current.position, { x: 0, y: verticalForce * 2 });
        } else if (e.key === ' ') {
          // Hard drop - instant settlement
          Matter.Body.setVelocity(currentShapeRef.current, { x: 0, y: 15 });
          // Force immediate settlement check
          setTimeout(() => checkAndSettleShape(), 200);
        }
      }
    };
  
    const handleKeyUp = (e) => {
      keysRef.current[e.key] = false;
    };
  
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
  
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);
  
  // MISSING: This is what you need for continuous left/right movement!
  useEffect(() => {
    const interval = setInterval(() => {
      if (!currentShapeRef.current || !gameActiveRef.current) return;
  
      const continuousHorizontalForce = 0.00008; // UPDATED: Really slow continuous movement
      const continuousVerticalForce = 0.00008;   // UPDATED: Really slow continuous movement
  
      if (keysRef.current['ArrowLeft'] || keysRef.current['a'] || keysRef.current['A']) {
        Matter.Body.applyForce(currentShapeRef.current, currentShapeRef.current.position, { x: -continuousHorizontalForce, y: 0 });
      }
      if (keysRef.current['ArrowRight'] || keysRef.current['d'] || keysRef.current['D']) {
        Matter.Body.applyForce(currentShapeRef.current, currentShapeRef.current.position, { x: continuousHorizontalForce, y: 0 });
      }
      if (keysRef.current['ArrowDown'] || keysRef.current['s'] || keysRef.current['S']) {
        Matter.Body.applyForce(currentShapeRef.current, currentShapeRef.current.position, { x: 0, y: continuousVerticalForce * 2 });
      }
    }, 32); // UPDATED: Slower interval for smoother slow movement
  
    return () => clearInterval(interval);
  }, []);
  
  

  useEffect(() => {
    let animationId;

    const updateRender = () => {
      if (engineRef.current) {
        const allShapes = Matter.Composite.allBodies(engineRef.current.world)
          .filter(body => body.label === 'shape')
          .map(shape => ({
            id: shape.id,
            x: shape.position.x,
            y: shape.position.y,
            angle: shape.angle,
            blocks: shape.shapeBlocks || [],
            color: shape.color || 'from-gray-400 to-gray-600',
            border: shape.border || 'border-gray-300',
            isCurrentShape: shape.isCurrentShape || false
          }));

        setRenderShapes(allShapes);
      }
      animationId = requestAnimationFrame(updateRender);
    };

    updateRender();

    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, []);
  
  // Add this function to handle discrete 90-degree rotation
  const rotateCurrentShape = () => {
    if (!currentShapeRef.current) return;

    // Get current shape blocks
    const currentBlocks = currentShapeRef.current.shapeBlocks;

    // Rotate blocks 90 degrees clockwise
    const rotatedBlocks = rotateShape(currentBlocks);

    // Check if rotation is valid (no collision with world bounds or other shapes)
    if (canRotate(rotatedBlocks, currentShapeRef.current.position)) {
      // Remove current shape from world
      Matter.World.remove(engineRef.current.world, currentShapeRef.current);

      // Create new rotated shape at same position
      const newShape = createPhysicsShape(
        currentShapeRef.current.shapeName,
        currentShapeRef.current.position.x,
        currentShapeRef.current.position.y,
        rotatedBlocks
      );

      // Preserve velocity
      Matter.Body.setVelocity(newShape, currentShapeRef.current.velocity);

      currentShapeRef.current = newShape;
    }
  };

  // Classic Tetris rotation function
  const rotateShape = (blocks) => {
    // Find bounding box center
    const xs = blocks.map(b => b[0]);
    const ys = blocks.map(b => b[1]);
    const centerX = (Math.min(...xs) + Math.max(...xs)) / 2;
    const centerY = (Math.min(...ys) + Math.max(...ys)) / 2;

    // Rotate 90 degrees clockwise around center
    return blocks.map(([x, y]) => [
      Math.round(centerX + (y - centerY)),
      Math.round(centerY - (x - centerX))
    ]);
  };

  // Check if rotation is valid
  const canRotate = (rotatedBlocks, position) => {
    // Convert to world coordinates
    const worldBlocks = rotatedBlocks.map(([bx, by]) => ({
      x: position.x + bx * BLOCK_SIZE,
      y: position.y + by * BLOCK_SIZE
    }));

    for (let block of worldBlocks) {
      // Check world bounds
      if (block.x < CANVAS_WIDTH / 2 - BASE_WIDTH / 2 ||
        block.x >= CANVAS_WIDTH / 2 + BASE_WIDTH / 2) {
        return false;
      }

      // Check collision with settled shapes
      for (let settled of settledShapesRef.current) {
        if (settled === currentShapeRef.current) continue;

        const distance = Math.sqrt(
          Math.pow(block.x - settled.position.x, 2) +
          Math.pow(block.y - settled.position.y, 2)
        );

        if (distance < BLOCK_SIZE * 1.5) {
          return false;
        }
      }
    }

    return true;
  };

  // Update the createPhysicsShape function to prevent merging
  const createPhysicsShape = (shapeName, x, y, customBlocks = null) => {
    const shapeData = SHAPES[shapeName];
    const blocks = customBlocks || shapeData.blocks;
  
    // Create individual rectangles for each block instead of hull - PREVENTS MERGING
    const bodies = blocks.map(([bx, by]) => {
      const blockX = x + bx * BLOCK_SIZE;
      const blockY = y + by * BLOCK_SIZE;
      
      return Matter.Bodies.rectangle(blockX, blockY, BLOCK_SIZE - 1, BLOCK_SIZE - 1, {
        render: { visible: false }
      });
    });
  
    // Create compound body from individual blocks
    const shapeBody = Matter.Body.create({
      parts: bodies,
      frictionAir: 0.02,
      friction: 0.8,
      restitution: 0.1,
      density: 0.0005,
      label: 'shape',
      render: { visible: false }
    });
  
    // Store shape information
    shapeBody.shapeBlocks = blocks;
    shapeBody.color = shapeData.color;
    shapeBody.border = shapeData.border;
    shapeBody.isCurrentShape = true;
    shapeBody.shapeName = shapeName;
  
    Matter.World.add(engineRef.current.world, shapeBody);
    return shapeBody;
  };
  
  // Update collision detection to be more specific
  useEffect(() => {
    const engine = Matter.Engine.create();
    engine.gravity.y = 1.0;
    engine.gravity.scale = 0.001;
    engineRef.current = engine;
  
    // Create runner
    const runner = Matter.Runner.create();
    runnerRef.current = runner;
  
    // Create base platform
    const baseCenterX = CANVAS_WIDTH / 2;
    const baseTop = CANVAS_HEIGHT - 35;
    const base = Matter.Bodies.rectangle(baseCenterX, baseTop + 5, BASE_WIDTH, 10, {
      isStatic: true,
      render: { visible: false },
      label: 'base'
    });
    baseRef.current = base;
  
    // Create sensors
    const voidSensor = Matter.Bodies.rectangle(CANVAS_WIDTH / 2, CANVAS_HEIGHT + 100, CANVAS_WIDTH * 3, 200, {
      isStatic: true,
      isSensor: true,
      render: { visible: false },
      label: 'void'
    });
    voidSensorRef.current = voidSensor;
  
    const leftSideVoidSensor = Matter.Bodies.rectangle(
      CANVAS_WIDTH / 2 - BASE_WIDTH / 2 - 30,
      CANVAS_HEIGHT / 2,
      60,
      CANVAS_HEIGHT,
      {
        isStatic: true,
        isSensor: true,
        render: { visible: false },
        label: 'sideVoid'
      }
    );
  
    const rightSideVoidSensor = Matter.Bodies.rectangle(
      CANVAS_WIDTH / 2 + BASE_WIDTH / 2 + 30,
      CANVAS_HEIGHT / 2,
      60,
      CANVAS_HEIGHT,
      {
        isStatic: true,
        isSensor: true,
        render: { visible: false },
        label: 'sideVoid'
      }
    );
  
    const finishSensor = Matter.Bodies.rectangle(CANVAS_WIDTH / 2, FINISH_LINE_Y, CANVAS_WIDTH, 20, {
      isStatic: true,
      isSensor: true,
      render: { visible: false },
      label: 'finish'
    });
    finishSensorRef.current = finishSensor;
  
    Matter.World.add(engine.world, [base, voidSensor, leftSideVoidSensor, rightSideVoidSensor, finishSensor]);
  
    // IMPROVED: Better collision detection
    Matter.Events.on(engine, 'collisionStart', (event) => {
      event.pairs.forEach((pair) => {
        const { bodyA, bodyB } = pair;
        
        // Get the parent bodies (in case of compound shapes)
        const parentA = bodyA.parent || bodyA;
        const parentB = bodyB.parent || bodyB;
  
        // Check void collisions more precisely
        if ((parentA === voidSensor && parentB.label === 'shape') ||
            (parentB === voidSensor && parentA.label === 'shape')) {
          const shape = parentA === voidSensor ? parentB : parentA;
          if (shape.label === 'shape') {
            handleShapeFellInVoid(shape);
          }
        }
  
        // Check side void collisions
        if ((parentA.label === 'sideVoid' && parentB.label === 'shape') ||
            (parentB.label === 'sideVoid' && parentA.label === 'shape')) {
          const shape = parentA.label === 'sideVoid' ? parentB : parentA;
          if (shape.label === 'shape') {
            handleShapeFellInVoid(shape);
          }
        }
  
        // Check finish line
        if ((parentA === finishSensor && parentB.label === 'shape') ||
            (parentB === finishSensor && parentA.label === 'shape')) {
          if (gameActiveRef.current) {
            handleWin();
          }
        }
  
        // Landing detection - only for current shape
        if (currentShapeRef.current && 
            ((parentA === currentShapeRef.current && (parentB.label === 'base' || parentB.label === 'shape')) ||
             (parentB === currentShapeRef.current && (parentA.label === 'base' || parentA.label === 'shape')))) {
          
          // Prevent duplicate settlement checks
          if (!landingCheckIntervalRef.current) {
            landingCheckIntervalRef.current = setTimeout(() => {
              checkAndSettleShape();
            }, 300); // Reduced from 500ms
          }
        }
      });
    });
  
    // ADDED: Prevent body merging
    Matter.Events.on(engine, 'beforeUpdate', () => {
      // Ensure shapes don't get too close and merge
      const allShapes = Matter.Composite.allBodies(engine.world).filter(body => body.label === 'shape');
      
      for (let i = 0; i < allShapes.length; i++) {
        for (let j = i + 1; j < allShapes.length; j++) {
          const bodyA = allShapes[i];
          const bodyB = allShapes[j];
          const distance = Matter.Vector.magnitude(Matter.Vector.sub(bodyA.position, bodyB.position));
          
          // If shapes are too close, apply separation force
          if (distance < BLOCK_SIZE * 1.2 && distance > 0) {
            const separation = Matter.Vector.normalise(Matter.Vector.sub(bodyA.position, bodyB.position));
            const force = Matter.Vector.mult(separation, 0.0001);
            Matter.Body.applyForce(bodyA, bodyA.position, force);
            Matter.Body.applyForce(bodyB, bodyB.position, Matter.Vector.neg(force));
          }
        }
      }
    });
  
    Matter.Runner.run(runner, engine);
    spawnNewShape();
  
    return () => {
      Matter.Runner.stop(runner);
      Matter.World.clear(engine.world);
      Matter.Engine.clear(engine);
      if (landingCheckIntervalRef.current) {
        clearTimeout(landingCheckIntervalRef.current);
      }
    };
  }, []);
  
  // IMPROVED: Better render loop with error handling
  useEffect(() => {
    let animationId;
  
    const updateRender = () => {
      try {
        if (engineRef.current && engineRef.current.world) {
          const allShapes = Matter.Composite.allBodies(engineRef.current.world)
            .filter(body => body && body.label === 'shape' && body.position) // Add safety checks
            .map(shape => {
              // Ensure shape has valid data before rendering
              if (!shape.position || !shape.shapeBlocks) return null;
              
              return {
                id: shape.id,
                x: shape.position.x,
                y: shape.position.y,
                angle: shape.angle || 0,
                blocks: shape.shapeBlocks || [],
                color: shape.color || 'from-gray-400 to-gray-600',
                border: shape.border || 'border-gray-300',
                isCurrentShape: shape.isCurrentShape || false
              };
            })
            .filter(shape => shape !== null); // Remove null entries
  
          setRenderShapes(allShapes);
        }
      } catch (error) {
        console.warn('Render update error:', error);
      }
      
      animationId = requestAnimationFrame(updateRender);
    };
  
    updateRender();
  
    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, []);
  
  // IMPROVED: Better shape settlement detection
  const checkAndSettleShape = () => {
    if (!currentShapeRef.current || !gameActiveRef.current) return;
  
    try {
      // More robust velocity check
      const velocityThreshold = 0.3; // Reduced threshold
      const angularVelocityThreshold = 0.1;
      
      const isSettled = 
        Math.abs(currentShapeRef.current.velocity.x) < velocityThreshold &&
        Math.abs(currentShapeRef.current.velocity.y) < velocityThreshold &&
        Math.abs(currentShapeRef.current.angularVelocity) < angularVelocityThreshold;
  
      if (isSettled) {
        settleCurrentShape();
      } else {
        // Clear previous timeout and set new one
        if (landingCheckIntervalRef.current) {
          clearTimeout(landingCheckIntervalRef.current);
        }
        landingCheckIntervalRef.current = setTimeout(() => {
          checkAndSettleShape();
        }, 200); // Faster checking
      }
    } catch (error) {
      console.warn('Settlement check error:', error);
      // Force settle if there's an error
      settleCurrentShape();
    }
  };
  

  const spawnNewShape = () => {
    if (!gameActiveRef.current) return;

    const shapeName = randomShape();
    currentShapeNameRef.current = shapeName;

    const shape = createPhysicsShape(
      shapeName,
      CANVAS_WIDTH / 2,
      50
    );

    currentShapeRef.current = shape;

    // Clear any existing landing check
    if (landingCheckIntervalRef.current) {
      clearTimeout(landingCheckIntervalRef.current);
      landingCheckIntervalRef.current = null;
    }
  };
  const settleCurrentShape = () => {
    if (!currentShapeRef.current) return;

    // Mark shape as settled and change its physics properties
    currentShapeRef.current.isCurrentShape = false;

    // Give settled shapes normal physics (more responsive to gravity)
    Matter.Body.set(currentShapeRef.current, {
      frictionAir: 0.005, // Less air friction
      density: 0.001 // Normal density
    });

    settledShapesRef.current.push(currentShapeRef.current);

    // Clear landing check
    if (landingCheckIntervalRef.current) {
      clearTimeout(landingCheckIntervalRef.current);
      landingCheckIntervalRef.current = null;
    }

    currentShapeRef.current = null;

    // Immediately spawn new shape (no delay)
    if (gameActiveRef.current) {
      setTimeout(() => spawnNewShape(), 100); // Very short delay for visual clarity
    }
  };

  // UPDATED: Heart break animation after 10 blocks fell (removed consecutive falls logic)
  const handleShapeFellInVoid = (shape) => {
    if (!gameActiveRef.current) return;

    setBlocksFallen(prev => {
      const newCount = prev + 1;
      if (newCount >= 10) { // UPDATED: Changed from 3 to 10
        // Trigger heart break animation
        setHeartBreakAnimation(true);
        setTimeout(() => setHeartBreakAnimation(false), 2000);
        loseLife();
      }
      return newCount;
    });

    // Remove the fallen shape
    Matter.World.remove(engineRef.current.world, shape);

    // Remove from settled shapes if it was there
    settledShapesRef.current = settledShapesRef.current.filter(s => s !== shape);

    // If it was the current shape, spawn a new one IMMEDIATELY
    if (currentShapeRef.current === shape) {
      currentShapeRef.current = null;
      if (landingCheckIntervalRef.current) {
        clearTimeout(landingCheckIntervalRef.current);
        landingCheckIntervalRef.current = null;
      }
      if (gameActiveRef.current) {
        // Immediate spawning - no delay
        spawnNewShape();
      }
    }
  };

  const loseLife = () => {
    setLives(prev => {
      const newLives = prev - 1;
      if (newLives <= 0) {
        handleGameOver();
      }
      return Math.max(0, newLives);
    });
    // Reset block count after losing a life
    setBlocksFallen(0);
  };

  const handleWin = () => {
    gameActiveRef.current = false;
    setWon(true);
    setGameOver(true);
  };

  const handleGameOver = () => {
    gameActiveRef.current = false;
    setGameOver(true);
  };

  const restart = () => {
    // Clear world
    Matter.World.clear(engineRef.current.world);

    // Reset game state
    setLives(3);
    setTime(0);
    setGameOver(false);
    setWon(false);
    setBlocksFallen(0);
    setHeartBreakAnimation(false); // NEW: Reset heart break animation
    startTimeRef.current = Date.now();
    gameActiveRef.current = true;
    settledShapesRef.current = [];
    currentShapeRef.current = null;

    // Clear timers
    if (landingCheckIntervalRef.current) {
      clearTimeout(landingCheckIntervalRef.current);
      landingCheckIntervalRef.current = null;
    }

    // Recreate world
    const engine = engineRef.current;

    const baseCenterX = CANVAS_WIDTH / 2;
    const baseTop = CANVAS_HEIGHT - 35;
    const base = Matter.Bodies.rectangle(baseCenterX, baseTop + 5, BASE_WIDTH, 10, {
      isStatic: true,
      render: { visible: false },
      label: 'base'
    });
    baseRef.current = base;

    const voidSensor = Matter.Bodies.rectangle(CANVAS_WIDTH / 2, CANVAS_HEIGHT + 100, CANVAS_WIDTH * 3, 200, {
      isStatic: true,
      isSensor: true,
      render: { visible: false },
      label: 'void'
    });
    voidSensorRef.current = voidSensor;

    // Recreate side void sensors with smaller size
    const leftSideVoidSensor = Matter.Bodies.rectangle(
      CANVAS_WIDTH / 2 - BASE_WIDTH / 2 - 30,
      CANVAS_HEIGHT / 2,
      60, // Smaller void
      CANVAS_HEIGHT,
      {
        isStatic: true,
        isSensor: true,
        render: { visible: false },
        label: 'sideVoid'
      }
    );

    const rightSideVoidSensor = Matter.Bodies.rectangle(
      CANVAS_WIDTH / 2 + BASE_WIDTH / 2 + 30,
      CANVAS_HEIGHT / 2,
      60, // Smaller void
      CANVAS_HEIGHT,
      {
        isStatic: true,
        isSensor: true,
        render: { visible: false },
        label: 'sideVoid'
      }
    );

    const finishSensor = Matter.Bodies.rectangle(CANVAS_WIDTH / 2, FINISH_LINE_Y, CANVAS_WIDTH, 20, {
      isStatic: true,
      isSensor: true,
      render: { visible: false },
      label: 'finish'
    });
    finishSensorRef.current = finishSensor;

    Matter.World.add(engine.world, [base, voidSensor, leftSideVoidSensor, rightSideVoidSensor, finishSensor]);

    spawnNewShape();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="relative">
        {/* Stats */}
        <div className="absolute -top-16 left-0 right-0 flex justify-between items-center text-white font-semibold bg-black/50 backdrop-blur-sm p-3 rounded-lg">
          <div>❤️ Lives: {lives}</div>
          <div>⏱️ {time}s</div>
          <div>📦 Fallen: {blocksFallen}/10</div> {/* UPDATED: Show progress to 10 */}
        </div>

        {/* Game Canvas */}
        <div
          ref={sceneRef}
          className="relative bg-gradient-to-b from-gray-100 to-gray-200 rounded-lg shadow-2xl overflow-hidden"
          style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}
        >
          {/* Finish Line */}
          <div
            className="absolute left-0 right-0 h-1 bg-red-500 z-20 animate-pulse"
            style={{ top: FINISH_LINE_Y }}
          >
            <div className="text-red-600 font-bold text-xs absolute -top-5 left-2">
              🏁 FINISH
            </div>
          </div>

          {/* Base Platform - UPDATED: Wider base */}
          <div
            className="absolute bg-gradient-to-r from-green-400 to-green-600 rounded-t-lg shadow-lg border-2 border-green-500"
            style={{
              bottom: 25,
              left: CANVAS_WIDTH / 2 - BASE_WIDTH / 2,
              width: BASE_WIDTH, // Now 220 instead of 160
              height: 10
            }}
          />

          {/* UPDATED: Smaller void indicators */}
          <div
            className="absolute bottom-0 left-0 bg-gradient-to-t from-red-900/60 to-transparent"
            style={{
              width: CANVAS_WIDTH / 2 - BASE_WIDTH / 2,
              height: 200
            }}
          >
            <div className="text-red-500 text-xs font-bold p-2">∞ VOID</div>
          </div>
          <div
            className="absolute bottom-0 right-0 bg-gradient-to-t from-red-900/60 to-transparent text-right"
            style={{
              width: CANVAS_WIDTH / 2 - BASE_WIDTH / 2,
              height: 200
            }}
          >
            <div className="text-red-500 text-xs font-bold p-2">VOID ∞</div>
          </div>

          {/* Physics Shapes */}
          {renderShapes.map(shape => (
            <div
              key={shape.id}
              className="absolute"
              style={{
                left: shape.x,
                top: shape.y,
                transform: `translate(-50%, -50%) rotate(${shape.angle}rad)`,
                transformOrigin: 'center',
              }}
            >
              {shape.blocks.map(([bx, by], blockIndex) => (
                <div
                  key={blockIndex}
                  className={`absolute bg-gradient-to-br ${shape.color} border-2 ${shape.border} rounded shadow-lg transition-all ${
                    shape.isCurrentShape ? 'opacity-90 ring-2 ring-yellow-300 ring-opacity-60 shadow-yellow-300/50' : 'opacity-100'
                  }`}
                  style={{
                    left: bx * BLOCK_SIZE - BLOCK_SIZE / 2,
                    top: by * BLOCK_SIZE - BLOCK_SIZE / 2,
                    width: BLOCK_SIZE,
                    height: BLOCK_SIZE,
                  }}
                />
              ))}
            </div>
          ))}

          {/* NEW: Heart Break Animation */}
          {heartBreakAnimation && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30">
              <div className="text-6xl animate-bounce">💔</div>
              <div className="text-red-500 font-bold text-xl text-center mt-2 animate-pulse">
                Heart Break!
              </div>
              <div className="text-white text-center text-sm">
                Lost a life! 10 blocks fell into the void
              </div>
            </div>
          )}
        </div>

        {/* Game Over Modal */}
        {gameOver && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center rounded-lg z-50">
            <div className="bg-white p-8 rounded-xl shadow-2xl text-center max-w-sm">
              <h2 className={`text-4xl font-bold mb-4 ${won ? 'text-green-600' : 'text-red-600'}`}>
                {won ? '🎉 YOU WON!' : '💀 GAME OVER'}
              </h2>
              <div className="space-y-2 mb-6 text-gray-700">
                <p className="text-xl">Time: <strong>{time}s</strong></p>
                <p>Shapes on Field: <strong>{renderShapes.length}</strong></p>
                <p>Shapes Fallen: <strong>{blocksFallen}</strong></p>
                {won && (
                  <p className="text-green-600 font-bold mt-4">
                    Tower reached the finish line! 🏆
                  </p>
                )}
              </div>
              <button
                onClick={restart}
                className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold py-3 px-8 rounded-lg transition-all hover:scale-105"
              >
                🔄 Play Again
              </button>
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="absolute -bottom-24 left-0 right-0 text-center text-black/80 text-xs space-y-1">
          <p className="font-semibold">Control the falling shape to stack on the green base!</p>
          <p>← → / A D: Move | ↑ / W: Rotate | ↓ / S: Fall Faster | Space: Hard Drop</p>
          <p>⚠️ Lose a life after 10 blocks fall into the void! 💔</p>
        </div>

        {isPaused && (
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
            <div className="text-white text-3xl font-bold">Paused</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TowerPhysics;
