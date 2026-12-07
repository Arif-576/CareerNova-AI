import { WorkspaceShell } from "@/components/workspace-shell";
import "./workspace.css";
import "./tools.css";
import "./responsive-overrides.css";
export default function WorkspaceLayout({children}:{children:React.ReactNode}){return <WorkspaceShell>{children}</WorkspaceShell>}
