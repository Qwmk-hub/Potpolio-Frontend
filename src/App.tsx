import TopBar from "./components/TopBar/TopBar";
import Header from "./components/Header/Header";
import NavBar from "./components/NavBar/NavBar";
import Showcase from "./components/Showcase/Showcase";
import Cards from "./components/Cards/Cards";

export default function App() {
  return (
    <>
      <TopBar />
      <Header />
      <NavBar />
      <main>
        <Showcase />
        <Cards />
      </main>
    </>
  );
}
