import { motion } from "framer-motion";
import Particles from "./Particles";
import CommandPanel from "./CommandPanel";

function Hero() {
  return (
    <div className="relative flex flex-col items-center justify-center px-6 text-center pt-32 pb-32 overflow-hidden bg-[linear-gradient(to_right,#1e293b20_1px,transparent_1px),linear-gradient(to_bottom,#1e293b20_1px,transparent_1px)] bg-[size:60px_60px]">

      <Particles />

      {/* Main Glow */}
      <div className="absolute w-96 h-96 bg-cyan-500/20 blur-3xl rounded-full top-20 left-1/2 -translate-x-1/2"></div>

      {/* Left Orb */}
      <div className="absolute w-72 h-72 bg-blue-500/10 blur-3xl rounded-full top-40 left-10"></div>

      {/* Right Orb */}
      <div className="absolute w-72 h-72 bg-purple-500/10 blur-3xl rounded-full bottom-10 right-10"></div>

      {/* Small Accent Glow */}
      <div className="absolute w-40 h-40 bg-cyan-400/10 blur-2xl rounded-full bottom-32 left-1/3"></div>

      {/* Hero Content */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1 }}
        className="relative z-10 flex flex-col items-center"
      >

        {/* Badge */}
        <div className="mb-6 border border-cyan-500/20 bg-slate-900/40 backdrop-blur-md px-4 py-2 rounded-full text-sm text-cyan-300">
          AI-Native Knowledge Infrastructure
        </div>

        {/* Heading */}
        <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-500 bg-clip-text text-transparent leading-tight">
          Cortex AI OS
        </h1>

        {/* Description */}
        <p className="mt-8 text-slate-400 text-lg md:text-xl max-w-2xl leading-relaxed">
          An intelligent operating system for semantic knowledge retrieval,
          source-grounded answers, and AI-powered document understanding.
        </p>

        {/* Buttons */}
        <div className="mt-10 flex flex-col sm:flex-row gap-4">

          <a href="#/workspace" className="bg-white text-black px-6 py-3 rounded-xl font-semibold hover:scale-105 transition duration-300 shadow-lg shadow-white/10">
            {import.meta.env.MODE === "pages" ? "Try the live demo" : "Launch Workspace"}
          </a>

          <a href="#architecture" className="border border-slate-700 bg-slate-900/40 backdrop-blur-md px-6 py-3 rounded-xl hover:bg-slate-800 transition duration-300">
            View Architecture
          </a>

        </div>

        {/* Floating Command Panel */}
        <CommandPanel />

      </motion.div>

    </div>
  );
}

export default Hero;
