import React from "react";

interface VectorTshirtProps {
  color: string;
  view: "front" | "back" | "side";
  className?: string;
}

export const VectorTshirt: React.FC<VectorTshirtProps> = ({
  color,
  view,
  className = "w-full h-full object-contain",
}) => {
  // Common shadow gradient definitions
  const renderDefs = () => (
    <defs>
      {/* 3D cylindrical shadow gradient */}
      <linearGradient id="bodyShadow" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#000000" stopOpacity="0.25" />
        <stop offset="15%" stopColor="#000000" stopOpacity="0.08" />
        <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.2" />
        <stop offset="85%" stopColor="#000000" stopOpacity="0.08" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.25" />
      </linearGradient>

      {/* Sleeve angle gradients */}
      <linearGradient id="leftSleeveShadow" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#000000" stopOpacity="0.2" />
        <stop offset="70%" stopColor="#FFFFFF" stopOpacity="0.0" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.15" />
      </linearGradient>
      
      <linearGradient id="rightSleeveShadow" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#000000" stopOpacity="0.2" />
        <stop offset="70%" stopColor="#FFFFFF" stopOpacity="0.0" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.15" />
      </linearGradient>
    </defs>
  );

  if (view === "back") {
    return (
      <svg
        viewBox="0 0 100 100"
        className={className}
        style={{ filter: "drop-shadow(0 8px 16px rgba(0,0,0,0.08))" }}
      >
        {renderDefs()}
        {/* Main Base Color Fabric */}
        <path
          d="M 38 12 C 45 13, 55 13, 62 12 L 80 18 L 92 35 L 82 42 L 72 32 L 72 90 L 28 90 L 28 32 L 18 42 L 8 35 L 20 18 Z"
          fill={color}
        />
        
        {/* 3D Shadows Layer (Multiply) */}
        <path
          d="M 38 12 C 45 13, 55 13, 62 12 L 80 18 L 92 35 L 82 42 L 72 32 L 72 90 L 28 90 L 28 32 L 18 42 L 8 35 L 20 18 Z"
          fill="url(#bodyShadow)"
          style={{ mixBlendMode: "multiply" }}
        />

        {/* Dynamic Wrinkles & Crease Lines */}
        <path
          d="M 32 35 C 40 45, 60 45, 68 35 M 35 60 C 45 65, 55 65, 65 60 M 38 78 C 48 81, 52 81, 62 78"
          fill="none"
          stroke="#000000"
          strokeWidth="0.8"
          strokeLinecap="round"
          opacity="0.15"
          style={{ mixBlendMode: "multiply" }}
        />

        {/* Collar band */}
        <path
          d="M 38 12 C 45 14, 55 14, 62 12 C 55 11, 45 11, 38 12 Z"
          fill="#000000"
          opacity="0.1"
          style={{ mixBlendMode: "multiply" }}
        />
      </svg>
    );
  }

  if (view === "side") {
    return (
      <svg
        viewBox="0 0 100 100"
        className={className}
        style={{ filter: "drop-shadow(0 8px 16px rgba(0,0,0,0.08))" }}
      >
        {renderDefs()}
        {/* Main Base Color Fabric */}
        <path
          d="M 50 12 L 35 25 L 25 45 L 38 48 L 46 32 L 45 90 L 65 90 L 65 25 L 50 12 Z"
          fill={color}
        />
        
        {/* Cylindrical Side Shadow */}
        <path
          d="M 50 12 L 35 25 L 25 45 L 38 48 L 46 32 L 45 90 L 65 90 L 65 25 L 50 12 Z"
          fill="url(#bodyShadow)"
          style={{ mixBlendMode: "multiply" }}
        />

        {/* Sleeve separation outline and seam shadow */}
        <path
          d="M 35 25 L 46 32"
          fill="none"
          stroke="#000000"
          strokeWidth="1.2"
          opacity="0.25"
          style={{ mixBlendMode: "multiply" }}
        />
        
        {/* Sleeve shading */}
        <path
          d="M 50 12 L 35 25 L 25 45 L 38 48 L 46 32 Z"
          fill="#000000"
          opacity="0.08"
          style={{ mixBlendMode: "multiply" }}
        />
        
        {/* Body creases */}
        <path
          d="M 46 45 C 50 48, 55 48, 62 45 M 46 68 C 50 71, 55 71, 62 68"
          fill="none"
          stroke="#000000"
          strokeWidth="0.8"
          opacity="0.15"
          style={{ mixBlendMode: "multiply" }}
        />
      </svg>
    );
  }

  // default: front view
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      style={{ filter: "drop-shadow(0 8px 16px rgba(0,0,0,0.08))" }}
    >
      {renderDefs()}
      {/* Main Base Color Fabric */}
      <path
        d="M 38 12 C 43 17, 57 17, 62 12 L 80 18 L 92 35 L 82 42 L 72 32 L 72 90 L 28 90 L 28 32 L 18 42 L 8 35 L 20 18 Z"
        fill={color}
      />
      
      {/* 3D Shadows Layer (Multiply) */}
      <path
        d="M 38 12 C 43 17, 57 17, 62 12 L 80 18 L 92 35 L 82 42 L 72 32 L 72 90 L 28 90 L 28 32 L 18 42 L 8 35 L 20 18 Z"
        fill="url(#bodyShadow)"
        style={{ mixBlendMode: "multiply" }}
      />

      {/* Sleeve crease layers for 3D depth */}
      <path
        d="M 28 32 L 18 42"
        fill="none"
        stroke="url(#leftSleeveShadow)"
        strokeWidth="1.2"
        style={{ mixBlendMode: "multiply" }}
      />
      <path
        d="M 72 32 L 82 42"
        fill="none"
        stroke="url(#rightSleeveShadow)"
        strokeWidth="1.2"
        style={{ mixBlendMode: "multiply" }}
      />

      {/* Dynamic Wrinkles & Crease Lines */}
      <path
        d="M 32 35 C 40 45, 60 45, 68 35 M 35 60 C 45 65, 55 65, 65 60 M 38 78 C 48 81, 52 81, 62 78"
        fill="none"
        stroke="#000000"
        strokeWidth="0.8"
        strokeLinecap="round"
        opacity="0.15"
        style={{ mixBlendMode: "multiply" }}
      />

      {/* Collar Shadow/Inner Hole */}
      <path
        d="M 38 12 C 43 17, 57 17, 62 12 C 57 13.5, 43 13.5, 38 12 Z"
        fill="#1A202C"
      />
      
      {/* Collar band outline */}
      <path
        d="M 38 12 C 43 17, 57 17, 62 12 C 59 15.5, 41 15.5, 38 12 Z"
        fill="#000000"
        opacity="0.15"
        style={{ mixBlendMode: "multiply" }}
      />
    </svg>
  );
};
