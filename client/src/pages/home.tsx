import { DonnaApp } from "@/components/DonnaApp";
import { TestComponent } from "@/components/TestComponent";

export default function Home() {
  // Temporarily show test component to debug routing
  try {
    return <DonnaApp />;
  } catch (error) {
    console.error("Error rendering DonnaApp:", error);
    return <TestComponent />;
  }
}
