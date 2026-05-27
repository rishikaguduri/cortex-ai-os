function Stats() {
  const stats = [
    {
      number: "12M+",
      label: "Documents Indexed",
    },
    {
      number: "98.2%",
      label: "Semantic Accuracy",
    },
    {
      number: "24ms",
      label: "Query Retrieval",
    },
  ];

  return (
    <div className="px-6 -mt-10 relative z-20">
      <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-6">

        {stats.map((stat, index) => (
          <div
            key={index}
            className="bg-slate-900/50 border border-slate-800 backdrop-blur-xl rounded-2xl p-8 text-center shadow-xl shadow-black/20 hover:border-cyan-500/30 transition duration-300"
          >
            <h2 className="text-4xl font-bold bg-gradient-to-r from-cyan-300 to-white bg-clip-text text-transparent">
              {stat.number}
            </h2>

            <p className="mt-3 text-slate-400">
              {stat.label}
            </p>
          </div>
        ))}

      </div>
    </div>
  );
}

export default Stats;