
import React, { useEffect, useState } from 'react';

const Heart: React.FC<{ left: number; size: number; delay: number }> = ({ left, size, delay }) => (
  <div 
    className="heart-particle text-pink-400"
    style={{
      left: `${left}%`,
      bottom: '10%',
      fontSize: `${size}px`,
      animationDelay: `${delay}s`
    }}
  >
    ❤️
  </div>
);

const HeartParticles: React.FC = () => {
  const [hearts, setHearts] = useState<{ id: number; left: number; size: number; delay: number }[]>([]);

  useEffect(() => {
    const newHearts = Array.from({ length: 20 }).map((_, i) => ({
      id: i,
      left: Math.random() * 90 + 5,
      size: Math.random() * 30 + 15,
      delay: Math.random() * 2
    }));
    setHearts(newHearts);
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-50">
      {hearts.map(h => (
        <Heart key={h.id} {...h} />
      ))}
    </div>
  );
};

export default HeartParticles;
