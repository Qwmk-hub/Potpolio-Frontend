import TopBar from "./components/TopBar/TopBar";
import Header from "./components/Header/Header";
import NavBar from "./components/NavBar/NavBar";
import Footer from "./components/Footer/Footer";
import Portfolio from "./content/Portfolio";
import { ContentProvider } from "./content/ContentContext";

export default function App() {
  return (
    <div className="app-shell">
      <TopBar />
      <Header />
      <NavBar />
      <ContentProvider><main><Portfolio /></main></ContentProvider>
      <Footer />
    </div>
  );
}
