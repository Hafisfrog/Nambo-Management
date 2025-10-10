import React, { useEffect, useState } from "react";
import "./Carousel.css";

// import รูปจาก assets
import img1 from "../assets/a.jpg";
import img2 from "../assets/aa.jpg";
import img3 from "../assets/aaa.jpg";

const images = [
  { src: img1, caption: "บรรยากาศศูนย์พัฒนาเด็กเล็ก" },
  { src: img2, caption: "การเรียนการสอนของคุณครู" },
  { src: img3, caption: "กิจกรรมของเด็ก ๆ" },
];

export default function Carousel() {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % images.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="carousel">
      {images.map((img, idx) => (
        <div
          key={idx}
          className={`carousel-item ${idx === current ? "active" : ""}`}
        >
          <img src={img.src} alt={`slide-${idx}`} />
          <div className="caption">{img.caption}</div>
        </div>
      ))}
      <div className="dots">
        {images.map((_, idx) => (
          <span
            key={idx}
            className={idx === current ? "dot active" : "dot"}
            onClick={() => setCurrent(idx)}
          />
        ))}
      </div>
    </div>
  );
}
