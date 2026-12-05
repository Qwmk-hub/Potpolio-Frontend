import TopBar from "./components/TopBar/TopBar";
import Header from "./components/Header/Header";
import NavBar from "./components/NavBar/NavBar";
import Portfolio from "./content/Portfolio";
import { ContentProvider } from "./content/ContentContext";

export default function App() {
  return (
    <>
      <TopBar />
      <Header />
      <NavBar />
      <ContentProvider><main><Portfolio /></main></ContentProvider>
    </>
  );
}
