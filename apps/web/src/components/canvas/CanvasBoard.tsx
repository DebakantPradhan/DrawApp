"use client";

import { useRef, useState } from "react";
import { useCanvasEngine } from "@/hooks/useCanvasEngine";
import { Toolbar } from "./Toolbar";
import { ToolType } from "@repo/canvas-engine/types";
import { EngineCallbacks } from "@repo/canvas-engine/engine";

export function CanvasBoard({
  callbacks,
  statusBanner,
}: {
  callbacks?: EngineCallbacks;
  statusBanner?: React.ReactNode;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<ToolType>("select");

  const engineRef = useCanvasEngine(canvasRef, callbacks);

  function handleToolChange(t: ToolType) {
    setTool(t);
    engineRef.current?.setTool(t);
  }

  return (
    <div style={{ position: "relative", height: "100vh", width: "100vw", overflow: "hidden" }}>
      <canvas ref={canvasRef} />
      <Toolbar selectedTool={tool} onSelect={handleToolChange} />
      {statusBanner}
    </div>
  );
}