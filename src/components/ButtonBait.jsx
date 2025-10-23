import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

const ButtonBait = ({ path, value }) => {
  const navi = useNavigate();

  return (
    <motion.button
      onClick={() => navi(`/${path}`)}
      className="rounded-xl bg-green-500 border border-green-400 p-3 m-5 ml-15 text-white font-semibold shadow-lg"
      // Framer Motion props
      whileHover={{ scale: 1.1, rotate: 2 }}
      whileTap={{ scale: 0.95, rotate: -2 }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 200, damping: 10 }}
    >
      {value}
    </motion.button>
  );
};

export default ButtonBait;
