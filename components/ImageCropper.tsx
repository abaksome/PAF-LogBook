
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ThemeConfig } from '../utils/theme';

const ImageCropperModal: React.FC<{
    imageSrc: string;
    onSave: (croppedImage: string) => void;
    onCancel: () => void;
    themeConfig: ThemeConfig;
}> = ({ imageSrc, onSave, onCancel, themeConfig }) => {
    const imgRef = useRef<HTMLImageElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [crop, setCrop] = useState({ x: 0, y: 0, width: 100, height: 100 });
    const [dragStart, setDragStart] = useState<{ x: number; y: number; cropX: number; cropY: number; } | null>(null);
    const [resizeHandle, setResizeHandle] = useState<string | null>(null);
    const [resizeScale, setResizeScale] = useState(1);
    const [dimensions, setDimensions] = useState({ originalW: 0, originalH: 0, finalW: 0, finalH: 0 });
    const [aspectRatio, setAspectRatio] = useState<number | null>(1); // Default to 1:1 for profile pictures

    const MIN_CROP_SIZE = 50;

    const drawImage = useCallback(() => {
        const canvas = canvasRef.current;
        const img = imgRef.current;
        if (canvas && img) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
                canvas.width = img.naturalWidth || img.width;
                canvas.height = img.naturalHeight || img.height;
                ctx.drawImage(img, 0, 0);
            }
        }
    }, []);

    useEffect(() => {
        const img = new Image();
        img.src = imageSrc;
        img.onload = () => {
            if (imgRef.current && canvasRef.current) {
                imgRef.current.src = imageSrc;
                drawImage();
                
                requestAnimationFrame(() => {
                    if (canvasRef.current) {
                        const rect = canvasRef.current.getBoundingClientRect();
                        const size = Math.min(rect.width, rect.height) * 0.8;
                        const initialCrop = {
                            x: (rect.width - size) / 2,
                            y: (rect.height - size) / 2,
                            width: size,
                            height: size // Default 1:1
                        };
                        setCrop(initialCrop);
                    }
                });
            }
        };
    }, [imageSrc, drawImage]);

    useEffect(() => {
        if (canvasRef.current && imgRef.current) {
            const rect = canvasRef.current.getBoundingClientRect();
            const ratio = rect.width ? imgRef.current.naturalWidth / rect.width : 1;
            
            const realW = Math.round(crop.width * ratio);
            const realH = Math.round(crop.height * ratio);
            
            setDimensions({
                originalW: realW,
                originalH: realH,
                finalW: Math.max(1, Math.round(realW * resizeScale)),
                finalH: Math.max(1, Math.round(realH * resizeScale))
            });
        }
    }, [crop, resizeScale]);

    const handleAspectRatioChange = (ratio: number | null) => {
        setAspectRatio(ratio);
        if (ratio && canvasRef.current) {
            const rect = canvasRef.current.getBoundingClientRect();
            let newWidth = crop.width;
            let newHeight = newWidth / ratio;
            
            // Fit height if needed
            if (newHeight > rect.height) {
                newHeight = rect.height * 0.8;
                newWidth = newHeight * ratio;
            }
             // Fit width if needed
            if (newWidth > rect.width) {
                newWidth = rect.width * 0.8;
                newHeight = newWidth / ratio;
            }

            const newX = Math.max(0, Math.min(crop.x + (crop.width - newWidth) / 2, rect.width - newWidth));
            const newY = Math.max(0, Math.min(crop.y + (crop.height - newHeight) / 2, rect.height - newHeight));
            
            setCrop({ x: newX, y: newY, width: newWidth, height: newHeight });
        }
    };

    const getCoords = (e: React.MouseEvent | React.TouchEvent | MouseEvent | TouchEvent) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        const rect = canvas.getBoundingClientRect();
        const clientX = 'touches' in e ? (e as any).touches[0].clientX : (e as any).clientX;
        const clientY = 'touches' in e ? (e as any).touches[0].clientY : (e as any).clientY;
        return {
            x: clientX - rect.left,
            y: clientY - rect.top,
        };
    };

    const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
        const { x, y } = getCoords(e);
        const handle = (e.target as HTMLElement).dataset.handle;
        if (handle) {
            setResizeHandle(handle);
        } else {
            setDragStart({ x, y, cropX: crop.x, cropY: crop.y });
        }
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
        window.addEventListener('touchmove', handleMouseMove);
        window.addEventListener('touchend', handleMouseUp);
    };

    const handleMouseMove = useCallback((e: MouseEvent | TouchEvent) => {
        const { x, y } = getCoords(e);
        const canvas = canvasRef.current;
        if (!canvas) return;

        if (dragStart) {
            let newX = dragStart.cropX + (x - dragStart.x);
            let newY = dragStart.cropY + (y - dragStart.y);
            newX = Math.max(0, Math.min(newX, canvas.getBoundingClientRect().width - crop.width));
            newY = Math.max(0, Math.min(newY, canvas.getBoundingClientRect().height - crop.height));
            setCrop(c => ({ ...c, x: newX, y: newY }));
        } else if (resizeHandle) {
            const rect = canvas.getBoundingClientRect();
            let newX = crop.x;
            let newY = crop.y;
            let newWidth = crop.width;
            let newHeight = crop.height;

            if (aspectRatio) {
                // Anchor determination
                const anchorX = resizeHandle.includes('l') ? crop.x + crop.width : crop.x;
                const anchorY = resizeHandle.includes('t') ? crop.y + crop.height : crop.y;
                
                let proposedWidth, proposedHeight;

                if (resizeHandle === 'l' || resizeHandle === 'r') {
                     // Side handles: adjust width, force height, center Y
                     proposedWidth = resizeHandle === 'l' ? Math.max(MIN_CROP_SIZE, anchorX - x) : Math.max(MIN_CROP_SIZE, x - anchorX);
                     proposedHeight = proposedWidth / aspectRatio;

                     // Center Y logic, check bounds
                     const centerY = crop.y + crop.height / 2;
                     if (centerY - proposedHeight / 2 < 0 || centerY + proposedHeight / 2 > rect.height) {
                         proposedHeight = Math.min(centerY, rect.height - centerY) * 2;
                         proposedWidth = proposedHeight * aspectRatio;
                     }
                     
                     newWidth = proposedWidth;
                     newHeight = proposedHeight;
                     newY = centerY - newHeight / 2;
                     newX = resizeHandle === 'l' ? anchorX - newWidth : anchorX;

                } else if (resizeHandle === 't' || resizeHandle === 'b') {
                    // Side handles: adjust height, force width, center X
                    proposedHeight = resizeHandle === 't' ? Math.max(MIN_CROP_SIZE, anchorY - y) : Math.max(MIN_CROP_SIZE, y - anchorY);
                    proposedWidth = proposedHeight * aspectRatio;

                    const centerX = crop.x + crop.width / 2;
                    if (centerX - proposedWidth / 2 < 0 || centerX + proposedWidth / 2 > rect.width) {
                         proposedWidth = Math.min(centerX, rect.width - centerX) * 2;
                         proposedHeight = proposedWidth / aspectRatio;
                    }
                    
                    newWidth = proposedWidth;
                    newHeight = proposedHeight;
                    newX = centerX - newWidth / 2;
                    newY = resizeHandle === 't' ? anchorY - newHeight : anchorY;

                } else {
                    // Corners: use X delta to drive size (or could use Y), respecting anchors
                    const signX = resizeHandle.includes('l') ? -1 : 1;
                    const signY = resizeHandle.includes('t') ? -1 : 1;
                    
                    proposedWidth = Math.abs(x - anchorX);
                    proposedWidth = Math.max(MIN_CROP_SIZE, proposedWidth);
                    proposedHeight = proposedWidth / aspectRatio;
                    
                    // Check boundaries
                    const targetY = anchorY + (signY * proposedHeight);
                    const targetX = anchorX + (signX * proposedWidth);
                    
                    if (targetY < 0 || targetY > rect.height) {
                         proposedHeight = signY < 0 ? anchorY : rect.height - anchorY;
                         proposedWidth = proposedHeight * aspectRatio;
                    }
                    // Re-check X after Y potential adjustment
                    const targetX2 = anchorX + (signX * proposedWidth);
                    if (targetX2 < 0 || targetX2 > rect.width) {
                        proposedWidth = signX < 0 ? anchorX : rect.width - anchorX;
                        proposedHeight = proposedWidth / aspectRatio;
                    }

                    newWidth = proposedWidth;
                    newHeight = proposedHeight;
                    newX = resizeHandle.includes('l') ? anchorX - newWidth : anchorX;
                    newY = resizeHandle.includes('t') ? anchorY - newHeight : anchorY;
                }
            } else {
                // Free resize
                if (resizeHandle.includes('r')) newWidth = Math.min(rect.width - newX, Math.max(MIN_CROP_SIZE, x - newX));
                if (resizeHandle.includes('l')) {
                    const rightEdge = crop.x + crop.width;
                    const proposedX = Math.max(0, Math.min(x, rightEdge - MIN_CROP_SIZE));
                    newWidth = rightEdge - proposedX;
                    newX = proposedX;
                }
                if (resizeHandle.includes('b')) newHeight = Math.min(rect.height - newY, Math.max(MIN_CROP_SIZE, y - newY));
                if (resizeHandle.includes('t')) {
                    const bottomEdge = crop.y + crop.height;
                    const proposedY = Math.max(0, Math.min(y, bottomEdge - MIN_CROP_SIZE));
                    newHeight = bottomEdge - proposedY;
                    newY = proposedY;
                }
            }

            setCrop({ x: newX, y: newY, width: newWidth, height: newHeight });
        }
    }, [dragStart, resizeHandle, crop, aspectRatio]);

    const handleMouseUp = () => {
        setDragStart(null);
        setResizeHandle(null);
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
        window.removeEventListener('touchmove', handleMouseMove);
        window.removeEventListener('touchend', handleMouseUp);
    };

    const handleSave = () => {
        const canvas = canvasRef.current;
        const img = imgRef.current;
        if (!canvas || !img) return;

        const rect = canvas.getBoundingClientRect();
        const scaleX = rect.width ? img.naturalWidth / rect.width : 1;
        const scaleY = rect.height ? img.naturalHeight / rect.height : 1;

        const sourceX = crop.x * scaleX;
        const sourceY = crop.y * scaleY;
        const sourceWidth = crop.width * scaleX;
        const sourceHeight = crop.height * scaleY;

        const finalWidth = Math.max(1, Math.round(sourceWidth * resizeScale));
        const finalHeight = Math.max(1, Math.round(sourceHeight * resizeScale));

        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = finalWidth;
        tempCanvas.height = finalHeight;
        const ctx = tempCanvas.getContext('2d');
        if (ctx) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(
                img,
                sourceX,
                sourceY,
                sourceWidth,
                sourceHeight,
                0, 0,
                finalWidth,
                finalHeight
            );
            onSave(tempCanvas.toDataURL('image/jpeg', 0.9));
        }
    };
    
    const cropBoxStyle: React.CSSProperties = {
        position: 'absolute',
        left: crop.x,
        top: crop.y,
        width: crop.width,
        height: crop.height,
        boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.5)',
        border: '1px solid white',
        cursor: 'move',
        touchAction: 'none',
    };
    const handleStyle = (pos: string): React.CSSProperties => {
        const style: React.CSSProperties = { position: 'absolute', width: 10, height: 10, background: 'white', border: '1px solid black', zIndex: 10 };
        if(pos.includes('t')) style.top = -5;
        if(pos.includes('b')) style.bottom = -5;
        if(pos.includes('l')) style.left = -5;
        if(pos.includes('r')) style.right = -5;
        if(pos === 't' || pos === 'b') { style.left = 'calc(50% - 5px)'; style.cursor = 'ns-resize'; }
        if(pos === 'l' || pos === 'r') { style.top = 'calc(50% - 5px)'; style.cursor = 'ew-resize'; }
        if(pos === 'tl' || pos === 'br') style.cursor = 'nwse-resize';
        if(pos === 'tr' || pos === 'bl') style.cursor = 'nesw-resize';
        return style;
    }

    return (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow-xl max-w-lg w-full m-4 flex flex-col max-h-[90vh]">
                <h3 className="text-xl font-bold mb-4 dark:text-white shrink-0">Crop & Resize Image</h3>
                <div className="flex-grow overflow-hidden flex items-center justify-center bg-black relative" onMouseDown={handleMouseDown} onTouchStart={handleMouseDown} style={{ userSelect: 'none' }}>
                    <canvas ref={canvasRef} style={{ maxWidth: '100%', maxHeight: '50vh', display: 'block' }} />
                    <div style={cropBoxStyle}>
                        {['tl', 't', 'tr', 'l', 'r', 'bl', 'b', 'br'].map(h => <div key={h} data-handle={h} style={handleStyle(h)} />)}
                    </div>
                </div>
                
                <div className="mt-4 space-y-3 p-3 bg-slate-50 dark:bg-slate-700/30 rounded-md shrink-0">
                    <div className="flex flex-col gap-2">
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Aspect Ratio</label>
                        <div className="flex flex-wrap gap-2">
                             {[
                                 { label: '1:1', value: 1 },
                                 { label: '16:9', value: 16/9 },
                                 { label: '4:3', value: 4/3 },
                                 { label: 'Free', value: null }
                             ].map((opt) => (
                                 <button
                                    key={opt.label}
                                    onClick={() => handleAspectRatioChange(opt.value)}
                                    className={`px-3 py-1 text-xs font-medium rounded-md border ${
                                        aspectRatio === opt.value 
                                        ? `${themeConfig.primaryBg} text-white border-transparent` 
                                        : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600'
                                    }`}
                                 >
                                     {opt.label}
                                 </button>
                             ))}
                        </div>
                    </div>

                    <div className="flex justify-between items-end border-t border-slate-200 dark:border-slate-600 pt-2 mt-2">
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Resize Output (Scale)</label>
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">{dimensions.finalW} x {dimensions.finalH} px</span>
                    </div>
                    <div className="flex items-center gap-4">
                        <span className="text-xs text-slate-500 dark:text-slate-400">10%</span>
                        <input 
                            type="range" 
                            min="0.1" 
                            max="1" 
                            step="0.01" 
                            value={resizeScale} 
                            onChange={(e) => setResizeScale(parseFloat(e.target.value))}
                            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-600 accent-purple-600"
                            title="Adjust slider to resize the output image"
                        />
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 w-8 text-right">{Math.round(resizeScale * 100)}%</span>
                    </div>
                </div>

                <div className="flex justify-end gap-4 mt-4 shrink-0">
                    <button onClick={onCancel} className="rounded-md bg-white dark:bg-slate-700 dark:text-slate-300 dark:ring-slate-600 dark:hover:bg-slate-600 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50">Cancel</button>
                    <button onClick={handleSave} className={`inline-flex justify-center rounded-md border border-transparent ${themeConfig.primaryBg} py-2 px-4 text-sm font-medium text-white shadow-sm ${themeConfig.primaryBgHover}`}>Save Image</button>
                </div>
            </div>
            <img ref={imgRef} src={imageSrc} style={{ display: 'none' }} alt="Source for cropping" />
        </div>
    );
};

export default ImageCropperModal;
