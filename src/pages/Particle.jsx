import React from 'react'
import {motion} from 'framer-motion'
const Particle = () => {
  return (
            <div className="fixed inset-0 pointer-events-none  overflow-hidden">
          {[...Array(50)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 bg-gray-200 rounded-2xl opacity-100" //ball
              initial={{
                x: Math.random() * window.innerWidth,
                y: Math.random() * window.innerHeight
              }}
              animate={{
                y: [null,-100],
               opacity: [0.2, 0],
              }}
              transition={{
                duration: Math.random() * 10 + 10,
                repeat: Infinity,
                ease: "linear"
              }}
              style={{
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 10}s`
              }}
            />
          ))}
        </div>
  )
}

export default Particle



// import React, { useState, useEffect } from "react";
// import { motion } from "framer-motion";

// const Particle = () => {
//   const [mouse, setMouse] = useState({ x: 0, y: 0 });

//   // Track mouse position
//   useEffect(() => {
//     const handleMove = (e) => setMouse({ x: e.clientX, y: e.clientY });
//     window.addEventListener("mousemove", handleMove);
//     return () => window.removeEventListener("mousemove", handleMove);
//   }, []);

//   return (
//     <div className="fixed inset-0 pointer-events-none overflow-hidden bg-black">
//       {[...Array(20)].map((_, i) => {
//         const startX = Math.random() * window.innerWidth;
//         const startY = Math.random() * window.innerHeight;

//         // Vector from mouse → particle
//         const dx = startX - mouse.x;
//         const dy = startY - mouse.y;
//         const dist = Math.sqrt(dx * dx + dy * dy);

//         // Repel radius
//         const repelRadius = 10;
//         let repelX = 0,
//           repelY = 0;

//         if (dist < repelRadius) {
//           const force = (repelRadius - dist) / repelRadius; // closer = stronger push
//           repelX = (dx / dist) * force * 10; // scale push strength
//           repelY = (dy / dist) * force * 10;
//         }

//         return (
//           <motion.div
//             key={i}
//             className="absolute w-2 h-2 bg-white rounded-full opacity-80"
//             initial={{
//               x: startX,
//               y: startY,
//             }}
//             animate={{
//               x: startX + repelX,
//               y: startY + repelY,
//               opacity: 1,
//             }}
//             transition={{
//               duration: 10,
//               ease: "easeOut",
//             }}
//           />
//         );
//       })}
//     </div>
//   );
// };

// export default Particle;
