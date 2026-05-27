function Particles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">

      {/* Particle 1 */}
      <div className="absolute w-2 h-2 bg-cyan-400 rounded-full top-20 left-20 opacity-40 animate-pulse"></div>

      {/* Particle 2 */}
      <div className="absolute w-3 h-3 bg-blue-400 rounded-full top-60 right-40 opacity-30 animate-pulse"></div>

      {/* Particle 3 */}
      <div className="absolute w-2 h-2 bg-purple-400 rounded-full bottom-40 left-1/3 opacity-40 animate-pulse"></div>

      {/* Particle 4 */}
      <div className="absolute w-2 h-2 bg-cyan-300 rounded-full bottom-20 right-20 opacity-30 animate-pulse"></div>

      {/* Particle 5 */}
      <div className="absolute w-1.5 h-1.5 bg-white rounded-full top-1/2 left-10 opacity-20 animate-pulse"></div>

      {/* Particle 6 */}
      <div className="absolute w-2 h-2 bg-cyan-500 rounded-full top-1/3 right-1/4 opacity-30 animate-pulse"></div>

    </div>
  );
}

export default Particles;