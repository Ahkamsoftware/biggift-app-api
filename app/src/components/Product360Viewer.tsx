import { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RotateCcw, ZoomIn, ZoomOut, X, Play, Pause } from "lucide-react";

interface Product360ViewerProps {
  isOpen: boolean;
  onClose: () => void;
  productName: string;
  productImage: string;
}

const Product360Viewer = ({ isOpen, onClose, productName, productImage }: Product360ViewerProps) => {
  const [currentFrame, setCurrentFrame] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [isAutoRotating, setIsAutoRotating] = useState(false);
  const [lastMouseX, setLastMouseX] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const autoRotateRef = useRef<NodeJS.Timeout | null>(null);

  // Generate 36 frames for smooth 360 rotation (10-degree increments)
  const totalFrames = 36;
  
  // Create array of rotated images using CSS transforms on the original image
  const generateFrameImages = () => {
    const frames = [];
    for (let i = 0; i < totalFrames; i++) {
      const rotation = (i * 360) / totalFrames;
      frames.push({
        rotation,
        transform: `rotateY(${rotation}deg)`
      });
    }
    return frames;
  };

  const frames = generateFrameImages();

  useEffect(() => {
    if (isOpen) {
      setCurrentFrame(0);
      setZoom(1);
      setIsAutoRotating(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isAutoRotating) {
      autoRotateRef.current = setInterval(() => {
        setCurrentFrame(prev => (prev + 1) % totalFrames);
      }, 100); // 100ms per frame for smooth rotation
    } else {
      if (autoRotateRef.current) {
        clearInterval(autoRotateRef.current);
      }
    }

    return () => {
      if (autoRotateRef.current) {
        clearInterval(autoRotateRef.current);
      }
    };
  }, [isAutoRotating, totalFrames]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setLastMouseX(e.clientX);
    setIsAutoRotating(false);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    
    const deltaX = e.clientX - lastMouseX;
    const frameChange = Math.round(deltaX / 10); // Sensitivity adjustment
    
    if (frameChange !== 0) {
      setCurrentFrame(prev => {
        let newFrame = prev + frameChange;
        if (newFrame < 0) newFrame = totalFrames + newFrame;
        if (newFrame >= totalFrames) newFrame = newFrame - totalFrames;
        return newFrame;
      });
      setLastMouseX(e.clientX);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 0.2, 3));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 0.2, 0.5));
  };

  const handleReset = () => {
    setCurrentFrame(0);
    setZoom(1);
    setIsAutoRotating(false);
  };

  const toggleAutoRotate = () => {
    setIsAutoRotating(prev => !prev);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl w-full h-[80vh] p-0">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="text-xl font-semibold">{productName} - 360° View</DialogTitle>
        </DialogHeader>
        
        <div className="flex-1 relative overflow-hidden">
          <div 
            ref={containerRef}
            className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 cursor-grab active:cursor-grabbing"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            <div 
              className="relative transition-transform duration-100 ease-out"
              style={{ 
                transform: `scale(${zoom})`,
                transformStyle: 'preserve-3d'
              }}
            >
              <div
                className="relative w-96 h-96 mx-auto"
                style={{
                  transform: frames[currentFrame].transform,
                  transformStyle: 'preserve-3d',
                  transition: isAutoRotating ? 'transform 0.1s linear' : 'none'
                }}
              >
                <img
                  src={productImage}
                  alt={`${productName} - Frame ${currentFrame + 1}`}
                  className="w-full h-full object-contain drop-shadow-2xl"
                  draggable={false}
                />
                
                {/* Shadow effect */}
                <div 
                  className="absolute -bottom-4 left-1/2 transform -translate-x-1/2 w-3/4 h-4 bg-black/20 rounded-full blur-md"
                  style={{ transform: 'rotateX(90deg) translateZ(-2px)' }}
                />
              </div>
            </div>
          </div>

          {/* Control Buttons */}
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-2 bg-white/95 backdrop-blur-sm rounded-lg p-3 shadow-lg border">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleAutoRotate}
              className={`flex items-center gap-1 ${isAutoRotating ? 'bg-brand-50 border-brand-100' : ''}`}
            >
              {isAutoRotating ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {isAutoRotating ? 'Pause' : 'Auto'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleZoomIn}
              className="flex items-center gap-1"
            >
              <ZoomIn className="h-4 w-4" />
              Zoom In
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleZoomOut}
              className="flex items-center gap-1"
            >
              <ZoomOut className="h-4 w-4" />
              Zoom Out
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="flex items-center gap-1"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
          </div>

          {/* Frame Counter and Instructions */}
          <div className="absolute top-4 left-4 bg-black/80 text-white px-4 py-3 rounded-lg text-sm space-y-1">
            <div className="font-semibold">Frame {currentFrame + 1} of {totalFrames}</div>
            <div className="text-xs opacity-90">Drag to rotate • Auto-rotate available</div>
          </div>

          {/* Progress Indicator */}
          <div className="absolute top-4 right-16 bg-white/90 rounded-lg p-2 shadow-lg">
            <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-blue-500 transition-all duration-200"
                style={{ width: `${((currentFrame + 1) / totalFrames) * 100}%` }}
              />
            </div>
          </div>

          {/* Close Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            className="absolute top-4 right-4 bg-white/90"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default Product360Viewer;
