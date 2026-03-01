import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import Sidebar from "@/components/Sidebar";
import ChatInterface from "@/components/ChatInterface";
import EmptyState from "@/components/EmptyState";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Layout() {
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [activeSession, setActiveSession] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchSessions = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/sessions`);
      setSessions(res.data);
    } catch (err) {
      console.error("Failed to fetch sessions:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchSession = useCallback(async (id) => {
    try {
      const res = await axios.get(`${API}/sessions/${id}`);
      setActiveSession(res.data);
    } catch (err) {
      console.error("Failed to fetch session:", err);
      toast.error("Failed to load session");
    }
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  useEffect(() => {
    if (activeSessionId) {
      fetchSession(activeSessionId);
    } else {
      setActiveSession(null);
    }
  }, [activeSessionId, fetchSession]);

  const createSession = async () => {
    try {
      const res = await axios.post(`${API}/sessions`, { title: "New Chat" });
      setSessions((prev) => [
        { id: res.data.id, title: res.data.title, has_image: false, message_count: 0, created_at: res.data.created_at, updated_at: res.data.updated_at },
        ...prev,
      ]);
      setActiveSessionId(res.data.id);
      setMobileOpen(false);
    } catch (err) {
      toast.error("Failed to create session");
    }
  };

  const deleteSession = async (id) => {
    try {
      await axios.delete(`${API}/sessions/${id}`);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeSessionId === id) {
        setActiveSessionId(null);
        setActiveSession(null);
      }
      toast.success("Session deleted");
    } catch (err) {
      toast.error("Failed to delete session");
    }
  };

  const refreshSession = async () => {
    if (activeSessionId) {
      await fetchSession(activeSessionId);
      await fetchSessions();
    }
  };

  const sidebarContent = (
    <Sidebar
      sessions={sessions}
      activeSessionId={activeSessionId}
      onSelect={(id) => {
        setActiveSessionId(id);
        setMobileOpen(false);
      }}
      onNewChat={createSession}
      onDelete={deleteSession}
      loading={loading}
    />
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] h-screen overflow-hidden" data-testid="app-layout">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col border-r bg-[hsl(var(--sidebar-bg))]" data-testid="desktop-sidebar">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="p-0 w-[280px]" data-testid="mobile-sidebar-sheet">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          {sidebarContent}
        </SheetContent>
      </Sheet>

      {/* Main content */}
      <main className="flex flex-col h-full overflow-hidden" data-testid="main-content">
        {/* Mobile header */}
        <div className="flex md:hidden items-center gap-3 px-3 py-2.5 border-b bg-background/90 backdrop-blur-md">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-xl"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            data-testid="mobile-menu-btn"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-md bg-primary flex items-center justify-center">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
            </div>
            <span className="font-bold text-sm tracking-tight" style={{ fontFamily: 'Manrope, sans-serif' }}>Visual<span className="text-primary">AI</span></span>
          </div>
        </div>

        {activeSession ? (
          <ChatInterface
            session={activeSession}
            onRefresh={refreshSession}
          />
        ) : (
          <EmptyState onNewChat={createSession} />
        )}
      </main>
    </div>
  );
}
