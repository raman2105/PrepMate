import React, { useEffect, useState } from 'react';
import img1 from './Images/1.png';
import img2 from './Images/2.jpg';
import img3 from './Images/3.jpg';
import img4 from './Images/4.jpg';

const images = [img1, img2, img3, img4];

const ImageCarousel = () => {
  const [current, setCurrent] = useState(0);
  const total = images.length;

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % total);
    }, 3000);
    return () => clearInterval(interval);
  }, [total]);

  return (
    <div className="w-full max-w-4xl relative overflow-hidden rounded-3xl shadow-[0_15px_60px_-15px_rgba(0,0,0,0.6)] bg-gradient-to-br from-white/10 to-black/10 backdrop-blur-md">
      {/* Image */}
      <div className="relative">
        <img
          src={images[current]}
          alt={`Slide ${current + 1}`}
          className="w-full h-[400px] object-cover transition-transform duration-700 ease-in-out transform hover:scale-[1.02] rounded-3xl"
        />

        {/* Gradient overlay for better contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent rounded-3xl pointer-events-none" />
      </div>

      {/* Dots */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2 bg-black/40 px-4 py-2 rounded-full shadow-md backdrop-blur-sm">
        {images.map((_, index) => (
          <div
            key={index}
            className={`rounded-full transition-all duration-300 ${
              index === current ? 'w-4 h-4 bg-white' : 'w-3 h-3 bg-white/50'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

export default ImageCarousel;
