import { AppHeader } from "@/components/app-header";
import { AssistantChat } from "@/components/assistant-chat";

export default function AssistantPage() {
  return (
    <div className="flex flex-1 flex-col">
      <AppHeader />
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-6 py-8">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-xl font-semibold">Assistant</h1>
          <p className="text-sm text-muted-foreground">
            Describe what you lost or found in your own words.
          </p>
        </div>
        <AssistantChat />
      </div>
    </div>
  );
}
