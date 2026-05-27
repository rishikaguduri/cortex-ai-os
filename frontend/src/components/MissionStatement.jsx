import { motion } from "framer-motion";

function MissionStatement() {
  return (
    <div className="relative px-6 py-48 overflow-hidden">

      {/* Background Glow */}
      <div className="absolute w-[700px] h-[700px] bg-cyan-500/10 blur-3xl rounded-full top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"></div>

      <div className="relative max-w-5xl mx-auto text-center">

        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          viewport={{ once: true }}
        >

          {/* Small Label */}
          <div className="inline-flex items-center gap-2 border border-cyan-500/20 bg-slate-900/40 backdrop-blur-xl px-5 py-2 rounded-full text-sm text-cyan-300 mb-8">

            <div className="w-2 h-2 rounded-full bg-cyan-300"></div>

            Future of Enterprise Intelligence

          </div>

          {/* Main Statement */}
          <h2 className="text-4xl md:text-7xl font-bold leading-tight bg-gradient-to-r from-white via-slate-200 to-slate-500 bg-clip-text text-transparent">

            Building the neural operating layer for the next generation of intelligent organizations.

          </h2>

          {/* Description */}
          <p className="mt-10 text-slate-400 text-xl leading-relaxed max-w-3xl mx-auto">

            Cortex transforms fragmented enterprise knowledge into a continuously evolving intelligence system capable of semantic reasoning, contextual retrieval, and collaborative AI orchestration.

          </p>

          {/* CTA */}
          <div className="mt-14 flex flex-col sm:flex-row justify-center gap-5">

            <button className="bg-white text-black px-8 py-4 rounded-2xl font-semibold hover:scale-105 transition duration-300 shadow-2xl shadow-white/10">
              Enter Cortex
            </button>

            <button className="border border-slate-700 bg-slate-900/40 backdrop-blur-xl px-8 py-4 rounded-2xl hover:bg-slate-800 transition duration-300">
              Explore Intelligence Layer
            </button>

          </div>

        </motion.div>

      </div>

    </div>
  );
}

export default MissionStatement;