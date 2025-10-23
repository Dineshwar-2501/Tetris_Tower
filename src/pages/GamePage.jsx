import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ButtonBait from '../components/ButtonBait'
import Login from '../components/Login'
import Particle from './Particle'

const GamePage = () => {
  const [user, setUser] = useState()

  useEffect(() => {
    const saved = localStorage.getItem("user")
    if (saved) {
      setUser(JSON.parse(saved))
    }
  }, []) // runs once when component mounts

  // Animation variants
  const containerVariants = {
    hidden: {
      opacity: 0,
      y: 50
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        staggerChildren: 0.2,
        ease: "easeOut"
      }
    },
    exit: {
      opacity: 0,
      y: -50,
      transition: {
        duration: 0.4
      }
    }
  }

  const itemVariants = {
    hidden: {
      opacity: 0,
      y: 30,
      scale: 0.9
    },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.5,
        ease: "easeOut"
      }
    }
  }

  const welcomeVariants = {
    hidden: {
      opacity: 0,
      x: -50
    },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.8,
        ease: "easeOut"
      }
    }
  }

  const buttonContainerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.15
      }
    }
  }

  const buttonVariants = {
    hidden: {
      opacity: 0,
      scale: 0.8,
      y: 20
    },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: "backOut"
      }
    },
    hover: {
      scale: 1.05,
      y: -5,
      transition: {
        duration: 0.2,
        ease: "easeInOut"
      }
    },
    tap: {
      scale: 0.98
    }
  }

  if (!user) {
    return (
      <AnimatePresence mode="wait">
        <motion.div
          key="login"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.5 }}
        >
          <Login
            onLogin={(u) => {
              setUser(u)
              localStorage.setItem("user", JSON.stringify(u)) // ✅ save here
            }}
          />
        </motion.div>
      </AnimatePresence>
    )
  }


  return (

    <AnimatePresence mode="wait">
    <Particle/>
      <motion.div
        key="gamepage"
        className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex flex-col items-center justify-center px-6 py-8"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
      >
        {/* Welcome Header */}
        <motion.div
          className="text-center mb-12"
          variants={itemVariants}
        >
          <motion.h1
            className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent mb-4"
            variants={welcomeVariants}
          >
            Game Hub
          </motion.h1>

          <motion.div
            className="space-y-2"
            variants={itemVariants}
          >
            <motion.p
              className="text-xl text-gray-300 font-medium"
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.2 }}
            >
              Welcome back, <span className="text-cyan-400 font-bold">{user.username}</span>!
            </motion.p>

            <motion.p
              className="text-gray-400"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              Choose your adventure
            </motion.p>
          </motion.div>
        </motion.div>

        {/* Game Buttons */}
        <motion.div
          className="flex flex-col sm:flex-row gap-6 w-full max-w-2xl"
          variants={buttonContainerVariants}
        >
          <motion.div
            className="flex-1"
            variants={buttonVariants}
            whileHover="hover"
            whileTap="tap"
          >
            <div className="bg-gradient-to-r from-red-500 to-orange-500 p-1 rounded-2xl shadow-2xl">
              <div className="bg-gray-900 rounded-xl p-6 h-full">
                <ButtonBait value={"Tetris Tower"} path={"tetris"} />
              </div>
            </div>
          </motion.div>

          <motion.div
            className="flex-1"
            variants={buttonVariants}
            whileHover="hover"
            whileTap="tap"
          >
            <div className="bg-gradient-to-r from-green-500 to-teal-500 p-1 rounded-2xl shadow-2xl">
              <div className="bg-gray-900 rounded-xl p-6 h-full">
                <ButtonBait value={"Tricky Tower"} path={"tricky"} />
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* Floating Particles Background Effect */}


        {/* User Info Panel */}
        <motion.div
          className="fixed top-4 right-4 bg-black/20 backdrop-blur-md rounded-xl p-4 border border-white/10"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 1, duration: 0.5 }}
        >
          <motion.p
            className="text-white font-medium"
            whileHover={{ scale: 1.05 }}
          >
            👤 {user.username}
          </motion.p>
        </motion.div>
        <motion.div
          className="fixed top-4 right-4 bg-black/20 backdrop-blur-md rounded-xl p-4 border border-white/10"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 1, duration: 0.5 }}
        >
          <motion.p
            className="text-white font-medium"
            whileHover={{ scale: 1.05 }}
          >
            👤 {user.username}
          </motion.p>

          <button
            onClick={() => {
              localStorage.removeItem("user")
              setUser(null)
            }}
            className="mt-2 text-sm text-red-400 hover:text-red-200"
          >
            Logout
          </button>
        </motion.div>



        {/* <motion.div
            className="flex-1"
            variants={buttonVariants}
            whileHover="hover"
            whileTap="tap"
          >
            <div className="bg-gradient-to-r from-red-500 to-orange-500 p-1 rounded-2xl shadow-2xl">
              <div className="bg-gray-900 rounded-xl p-6 h-full">
                <ButtonBait value={"Particle"} path={"Particle"} />
              </div>
            </div>
          </motion.div> */}


      </motion.div>
    </AnimatePresence>
  )
}

export default GamePage