import { motion } from "framer-motion";

function Features() {
  const features = [
    {
      title: "Semantic Search",
      description:
        "Search across documents using AI-powered contextual understanding.",
    },
    {
      title: "AI Workspace",
      description:
        "Ask questions, summarize documents, and save evidence-backed research in your workspace.",
    },
    {
      title: "Knowledge Retrieval",
      description:
        "Find relevant excerpts using vector-based search.",
    },
  ];

  return (
    <div className="px-6 py-32 relative">

      <div className="max-w-6xl mx-auto">

        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
          className="text-center"
        >

          <h2 className="text-5xl font-bold">
            Core Capabilities
          </h2>

          <p className="text-slate-400 text-center mt-6 max-w-2xl mx-auto text-lg leading-relaxed">
            Cortex combines AI, semantic indexing, and intelligent collaboration
            systems into one unified operating environment.
          </p>

        </motion.div>

        {/* Feature Grid */}
        <div className="grid md:grid-cols-3 gap-8 mt-20">

          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.7,
                delay: index * 0.2,
              }}
              viewport={{ once: true }}
              className="group relative bg-slate-900/50 border border-slate-800 rounded-2xl p-8 backdrop-blur-md hover:border-cyan-500/40 transition duration-500 overflow-hidden"
            >

              {/* Hover Glow */}
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 via-cyan-500/5 to-purple-500/0 opacity-0 group-hover:opacity-100 transition duration-500"></div>

              {/* Content */}
              <div className="relative z-10">

                <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mb-6">
                  <div className="w-3 h-3 rounded-full bg-cyan-300"></div>
                </div>

                <h3 className="text-2xl font-semibold">
                  {feature.title}
                </h3>

                <p className="text-slate-400 mt-4 leading-relaxed">
                  {feature.description}
                </p>

              </div>

            </motion.div>
          ))}

        </div>

      </div>

    </div>
  );
}

export default Features;
