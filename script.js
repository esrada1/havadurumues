const searchBtn = document.getElementById("searchBtn");
const searchToggle = document.getElementById("search-toggle");
const searchPanel = document.getElementById("search-panel");

// 1. Arama Panelini Aç/Kapat
searchToggle.addEventListener("click", () => {
    searchPanel.classList.toggle("active");
});

// 2. Sayfa Yüklendiğinde Otomatik Konum Al
window.onload = () => {
    // Arama kutusunu varsayılan olarak gizli tut
    searchPanel.classList.remove("active");

    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                getCityNameFromCoords(lat, lon);
                getWeather(lat, lon);
            },
            () => {
                // Konum reddedilirse varsayılan olarak Mardin
                const defaultLat = 37.3129;
                const defaultLon = 40.7339;
                getCityNameFromCoords(defaultLat, defaultLon);
                getWeather(defaultLat, defaultLon);
            }
        );
    }
};

// 3. Manuel Arama
searchBtn.addEventListener("click", () => {
    const city = document.getElementById("cityInput").value;
    if (city) {
        getCoordinates(city);
        // Arama yapıldıktan sonra paneli kapat
        searchPanel.classList.remove("active");
    }
});

// 4. Koordinattan Şehir İsmi Bulma
async function getCityNameFromCoords(lat, lon) {
    try {
        const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`;
        const response = await fetch(url);
        const data = await response.json();
        const city = data.address.city || data.address.town || data.address.province || data.address.village || "Konum Belirlendi";
        document.getElementById("cityName").innerText = city;
    } catch (error) {
        document.getElementById("cityName").innerText = "Hava Durumu";
    }
}

// 5. Şehir İsmiyle Koordinat Bulma (Arama)
async function getCoordinates(city) {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1&language=tr&format=json`;
    const response = await fetch(geoUrl);
    const data = await response.json();

    if (data.results && data.results.length > 0) {
        const { latitude, longitude, name } = data.results[0];
        document.getElementById("cityName").innerText = name;
        getWeather(latitude, longitude);
    } else {
        alert("Şehir bulunamadı!");
    }
}

// 6. Hava Durumu Verilerini Çekme ve UI Güncelleme
async function getWeather(lat, lon) {
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=weathercode,temperature_2m_max&timezone=auto`;
    
    try {
        const response = await fetch(weatherUrl);
        const data = await response.json();

        // Mevcut Durum
        const current = data.current_weather;
        document.getElementById("temp").innerText = `${Math.round(current.temperature)}°C`;
        document.getElementById("description").innerText = getWeatherDesc(current.weathercode);
        updateBackground(current.weathercode);

        // 5 GÜNLÜK TABLO OLUŞTURMA
        const forecastDiv = document.getElementById("forecast");
        forecastDiv.innerHTML = ""; // Temizle

        for (let i = 0; i < 5; i++) {
            const date = new Date(data.daily.time[i]).toLocaleDateString('tr-TR', {weekday: 'short'});
            const maxTemp = Math.round(data.daily.temperature_2m_max[i]);
            const code = data.daily.weathercode[i];

            // Her gün için dikey bir sütun oluştur (forecast-column)
            forecastDiv.innerHTML += `
                <div class="forecast-column">
                    <span class="day-name">${date}</span>
                    <span class="weather-desc">${getWeatherDesc(code)}</span>
                    <span class="max-temp">${maxTemp}°C</span>
                </div>
            `;
        }
    } catch (error) {
        console.error("Hava durumu çekilemedi", error);
    }
}

// 7. Yardımcı Fonksiyonlar
function updateBackground(code) {
    let bgClass = "bg-default";
    
    // WMO Hava Durumu Kodlarına Göre Sınıf Seçimi
    if (code === 0 || code === 1) {
        bgClass = "bg-sunny"; // Açık veya Az Bulutlu (Mumbai 28°C için burası çalışacak)
    } 
    else if (code === 2 || code === 4) {
        bgClass = "bg-clouds"; // Parçalı Bulutlu veya Kapalı
    } 
    else if (code >= 45) {
        bgClass = "bg-rain"; // Sis, Yağmur, Kar, Fırtına (Hepsi için yağmurlu/koyu tema)
    }
    
    // Sadece body sınıfını değiştiriyoruz, renklerle oynamıyoruz
    document.body.className = bgClass;
}

function getWeatherDesc(code) {
    const codes = { 
        0: "Açık", 1: "Az Bulutlu", 2: "Parçalı Bulutlu", 3: "Güneşli", 4: "Bulutlu",
        45: "Sisli", 48: "Kırağı", 51: "Hafif Çiseleme", 61: "Hafif Yağmur", 
        71: "Kar Yağışlı", 95: "Fırtına" 
    };
    return codes[code] || "Değişken";
}