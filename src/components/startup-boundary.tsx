import React from "react";
import {Button} from "@/components/ui/button";
export class StartupBoundary extends React.Component<React.PropsWithChildren, {error: Error | null}> {
  /** @type {{error:Error|null}} */
  state: {error: Error | null} = {error:null};
  /** @param {Error} error */
  static getDerivedStateFromError(error: Error){return {error}}
  /** @param {Error} error @param {import("react").ErrorInfo} info */
  componentDidCatch(error: Error,info: React.ErrorInfo){console.error("Recipe Studio render failed",error,info.componentStack)}
  render(){
    if(this.state.error)return <div role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background p-6 text-center text-foreground"><strong>Recipe Studio を表示できませんでした</strong><p>再読み込みしてください。</p><code className="block truncate font-mono text-xs text-muted-foreground">{String(this.state.error.message||this.state.error)}</code><Button onClick={()=>location.reload()}>再読み込み</Button></div>;
    return this.props.children;
  }
}
