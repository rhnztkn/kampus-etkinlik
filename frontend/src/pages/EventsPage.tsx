import { useEffect, useState } from "react";
import { getErrorMessage } from "../api/client";
import { getEvents } from "../api/event-service";
import { useEvents } from "../context/EventsContext";
import type { CampusEvent, Category } from "../types/campus-event";
import EventFilter from "../components/events/EventFilter";
import EventList from "../components/events/EventList";
import { ErrorMessage, Loading } from "../components/common/StatusMessage";

function EventsPage() {
  // Süzme yokken liste EventsContext'ten gelir (GET /events)
  const { events, loading, error } = useEvents();

  // Filtre sadece bu sayfanın işi; bu yüzden context'te değil, burada
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<Category | "">("");
  const filtering = query.trim() !== "" || chosen !== "";

  // Arama ya da kategori değişince süzmeyi backend yapar: GET /events?search=…&category=…
  const [results, setResults] = useState<CampusEvent[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  // Değer değiştiği anda "Yükleniyor…" görünsün; istek effect'te atılır
  function changeQuery(text: string) {
    setQuery(text);
    setSearching(true);
    setSearchError("");
  }
  function changeCategory(category: Category | "") {
    setChosen(category);
    setSearching(true);
    setSearchError("");
  }

  useEffect(() => {
    if (!filtering) return;
    let active = true;
    // Her tuşta değil, yazma bitince (300 ms) istek atılır
    const timer = setTimeout(async () => {
      try {
        const list = await getEvents({ search: query, category: chosen });
        if (active) setResults(list);
      } catch (err) {
        if (active) setSearchError(getErrorMessage(err));
      } finally {
        if (active) setSearching(false);
      }
    }, 300);
    return () => {
      active = false; // eski aramanın yanıtı yenisinin üstüne yazılmasın
      clearTimeout(timer);
    };
  }, [filtering, query, chosen]);

  const list = filtering ? results : events;
  const isLoading = filtering ? searching : loading;
  const errorText = filtering ? searchError : error;

  // Sırayla: yükleniyor mu → hata var mı → liste boş mu → kartlar
  let content;
  if (isLoading) {
    content = <Loading />;
  } else if (errorText) {
    content = <ErrorMessage message={errorText} />;
  } else if (list.length === 0) {
    content = (
      <p className="sonuc">{filtering ? "Aramanıza uygun etkinlik bulunamadı." : "Henüz etkinlik yok."}</p>
    );
  } else {
    content = (
      <>
        <p className="sonuc" aria-live="polite">
          {list.length} etkinlik listeleniyor.
        </p>
        <EventList events={list} />
      </>
    );
  }

  return (
    <section aria-labelledby="liste-baslik">
      <h2 id="liste-baslik" className="bolum-baslik">
        Tüm Etkinlikler
      </h2>
      <EventFilter
        searchText={query}
        category={chosen}
        onSearchChange={changeQuery}
        onCategoryChange={changeCategory}
      />
      {content}
    </section>
  );
}

export default EventsPage;
