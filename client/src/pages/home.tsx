import { ChatArea } from "@/components/ChatArea";

export default function Home() {
  return (
    <div className="flex h-screen max-h-screen overflow-hidden bg-background text-foreground">
      <ChatArea />
    </div>
  );
}
