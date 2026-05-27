import { motion } from "framer-motion";

function NeuralGrid() {
  const nodes = Array.from({ length: 20 });

  return (
    <div className="relative px-6 py-40 overflow-hidden">

      {/* Background Glow */}
      <div className="absolute w-[500px] h-[500px] bg-cyan-500/10 blur-3xl rounded-full top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"></div>

      <div className="relative max-w-6xl mx-auto">

        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          viewport={{ once: true }}
          className="text-center"
        >

          <h2 className="text-4xl md:text-6xl font-bold">
            Neural Intelligence Layer
          </h2>

          <p className="mt-6 text-slate-400 text-lg max-w-3xl mx-auto leading-relaxed">
            Cortex continuously maps semantic relationships, enterprise context,
            and AI retrieval pathways into an intelligent neural infrastructure.
          </p>

        </motion.div>

        {/* Neural Visualization */}
        <div className="relative mt-24 h-[500px] border border-slate-800 rounded-3xl bg-slate-900/40 backdrop-blur-xl overflow-hidden">

          {/* Grid Background */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b20_1px,transparent_1px),linear-gradient(to_bottom,#1e293b20_1px,transparent_1px)] bg-[size:50px_50px]"></div>

          {/* Nodes */}
          {nodes.map((_, index) => {
            const top = Math.random() * 90;
            const left = Math.random() * 90;

            return (
              <motion.div
                key={index}
                initial={{ opacity: 0.3 }}
                animate={{
                  opacity: [0.3, 1, 0.3],
                  scale: [1, 1.4, 1],
                }}
                transition={{
                  duration: 3 + Math.random() * 2,
                  repeat: Infinity,
                  delay: Math.random() * 2,
                }}
                className="absolute w-3 h-3 rounded-full bg-cyan-400 shadow-lg shadow-cyan-400/50"
                style={{
                  top: `${top}%`,
                  left: `${left}%`,
                }}
              />
            );
          })}

          {/* Center Core */}
          <motion.div
            animate={{
              scale: [1, 1.1, 1],
              opacity: [0.7, 1, 0.7],
            }}
            transition={{
              duration: 4,
              repeat: Infinity,
            }}
            className="absolute top-1/2 left-1/2 w-28 h-28 rounded-full bg-cyan-400/20 border border-cyan-400/40 backdrop-blur-xl -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
          >

            <div className="w-10 h-10 rounded-full bg-cyan-300 shadow-2xl shadow-cyan-300/50"></div>

          </motion.div>

        </div>

      </div>

    </div>
  );
}

export default NeuralGrid;