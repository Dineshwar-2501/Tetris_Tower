

import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'

const Login = ({ onLogin }) => {
  const [username, setUsername] = useState("")
  const [age, setAge] = useState(18)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Mock navigation since useNavigate isn't available
  const navi = useNavigate()
  useEffect(() => {
    const storedUser = localStorage.getItem("user")
    if (storedUser) {
      navi('/') // already logged in, go to home
    }
  }, [navi])


  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!username.trim()) return
    
    setIsSubmitting(true)
    
    // Simulate loading
    await new Promise(resolve => setTimeout(resolve, 800))
    
    const userData = { username, age }
    // localStorage.setItem("user", JSON.stringify(userData))
    onLogin?.(userData)
    navi('/')
    
    setIsSubmitting(false)
  }

  const containerVariants = {
    hidden: { 
      opacity: 0,
      y: 50,
      scale: 0.9
    },
    visible: { 
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.6,
        ease: "easeOut",
        staggerChildren: 0.1
      }
    }
  }

  const itemVariants = {
    hidden: { 
      opacity: 0,
      y: 20
    },
    visible: { 
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: "easeOut"
      }
    }
  }

  const getAgeCategory = (age) => {
    if (age < 13) return { text: "Kid", color: "text-green-400", emoji: "🧒" }
    if (age < 18) return { text: "Teen", color: "text-blue-400", emoji: "🧑‍🎓" }
    if (age < 25) return { text: "Young Adult", color: "text-purple-400", emoji: "🎮" }
    if (age < 35) return { text: "Adult", color: "text-orange-400", emoji: "💼" }
    if (age < 50) return { text: "Experienced", color: "text-yellow-400", emoji: "🏆" }
    return { text: "Wise", color: "text-pink-400", emoji: "🧙‍♂️" }
  }

  const ageCategory = getAgeCategory(parseInt(age))

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 flex items-center justify-center p-4">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-to-br from-blue-500/10 to-transparent rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-gradient-to-tl from-purple-500/10 to-transparent rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <motion.form 
        onSubmit={handleSubmit}
        className="relative z-10 bg-black/40 backdrop-blur-2xl border border-white/20 p-10 rounded-3xl shadow-2xl w-full max-w-md"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Header */}
        <motion.div 
          className="text-center mb-8"
          variants={itemVariants}
        >
          <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent mb-2">
            Welcome Player
          </h1>
          <p className="text-gray-300">Ready to start your adventure?</p>
        </motion.div>

        {/* Username Field */}
        <motion.div 
          className="mb-6"
          variants={itemVariants}
        >
          <label 
            htmlFor="username" 
            className="block text-white font-semibold mb-3 text-lg"
          >
            Choose Your Username
          </label>
          <motion.input 
            type="text" 
            name='username' 
            id='username' 
            required 
            onChange={(e) => setUsername(e.target.value)}
            value={username}
            className="w-full bg-white/10 backdrop-blur-sm border border-white/30 rounded-xl px-4 py-3 text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent transition-all duration-300"
            placeholder="Enter your gaming name..."
            whileFocus={{ scale: 1.02 }}
            transition={{ duration: 0.2 }}
          />
          {username && (
            <motion.p 
              className="mt-2 text-cyan-400 text-sm"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              ✓ Looking good, {username}!
            </motion.p>
          )}
        </motion.div>

        {/* Age Field */}
        <motion.div 
          className="mb-8"
          variants={itemVariants}
        >
          <label 
            htmlFor="age" 
            className="block text-white font-semibold mb-3 text-lg"
          >
            Age: <span className={`${ageCategory.color} font-bold`}>{age}</span>
            <span className="ml-2">{ageCategory.emoji}</span>
          </label>
          
          <motion.div className="relative">
            <input 
              type="range" 
              name="age" 
              id="age" 
              min={10} 
              max={60} 
              step={1} 
              onChange={(e) => setAge(e.target.value)} 
              value={age}
              className="w-full h-3 bg-white/20 rounded-lg appearance-none cursor-pointer slider"
              style={{
                background: `linear-gradient(to right, #06b6d4 0%, #8b5cf6 ${((age-10)/50)*100}%, rgba(255,255,255,0.2) ${((age-10)/50)*100}%, rgba(255,255,255,0.2) 100%)`
              }}
            />
            <div className="flex justify-between text-xs text-gray-400 mt-2">
              <span>10</span>
              <span className={`${ageCategory.color} font-semibold`}>
                {ageCategory.text}
              </span>
              <span>60</span>
            </div>
          </motion.div>
        </motion.div>

        {/* Submit Button */}
        <motion.button 
          type='submit' 
          className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold py-4 px-6 rounded-xl shadow-lg transform transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          variants={itemVariants}
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.98 }}
          disabled={!username.trim() || isSubmitting}
        >
          {isSubmitting ? (
            <div className="flex items-center justify-center gap-2">
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              Loading...
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2">
              <span>🎮</span>
              Start Playing
            </div>
          )}
        </motion.button>

        {/* Footer */}
        <motion.p 
          className="text-center text-gray-400 text-sm mt-6"
          variants={itemVariants}
        >
          Your gaming journey begins here
        </motion.p>
      </motion.form>

      <style jsx>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: linear-gradient(45deg, #06b6d4, #8b5cf6);
          cursor: pointer;
          box-shadow: 0 4px 8px rgba(0,0,0,0.3);
          border: 2px solid white;
          transition: all 0.2s ease;
        }
        
        .slider::-webkit-slider-thumb:hover {
          transform: scale(1.1);
          box-shadow: 0 6px 12px rgba(0,0,0,0.4);
        }
        
        .slider::-moz-range-thumb {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: linear-gradient(45deg, #06b6d4, #8b5cf6);
          cursor: pointer;
          border: 2px solid white;
          box-shadow: 0 4px 8px rgba(0,0,0,0.3);
        }
      `}</style>
    </div>
  )
}

export default Login


// import React, { useEffect, useState } from 'react'
// import{useNavigate} from 'react-router-dom'
// const Login = ({onLogin}) => {
//   const [username,setUsername]=useState("");
//   const [age,setAge]=useState(18);
//   const navi=useNavigate()

//   useEffect(()=>{
//     const Storeduser=localStorage.getItem("user")
//     if (Storeduser) {
//       navi('/')
//     }
//   },[navi])


//   const handleSubmit=(e)=>{
//     e.preventDefault();
//     if (!username.trim()) return;
//     const userData={username,age}
//     localStorage.setItem("user",JSON.stringify(userData))
//     onLogin?.(userData)
//     navi('/')
//   }
  
//   return (
//     <form onSubmit={handleSubmit} className='flex flex-col items-center justify-center-safe min-h-120 w-fit mx-auto  text-xl font-bold gap-3 backdrop-blur-2xl border p-10 rounded-3xl shadow-lg bg-white/30'>
//       <label htmlFor="username" className='text-left mr-40'>USERNAME: </label>
//       <input type="text" name='username' id='username' required onChange={(e)=>setUsername(e.target.value)}  value={username}  className='border-1 rounded-lg'/>
//       <label className='mr-40' htmlFor="age">AGE: <span>{age}</span></label>
//       <input type="range" name="age" id="age" min={10} max={60} step={1} onChange={(e)=>setAge(e.target.value)} value={age} /> 
//       <button type='submit' className='mt-10 bg-green-500 text-gray-100 px-10 py-3 rounded-xl shadow-inner' >Play</button>
//     </form>
//   )
// }

// export default Login
