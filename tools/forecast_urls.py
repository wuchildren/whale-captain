# Same URLs as js/forecast.js
LAT, LON, LON_WX = 23.98, 121.72, 121.62
def marine_url():
    return (f"https://marine-api.open-meteo.com/v1/marine?latitude={LAT}&longitude={LON}"
            "&hourly=wave_height,swell_wave_height,wave_period&forecast_days=7&timezone=Asia%2FTaipei")
def weather_url():
    return (f"https://api.open-meteo.com/v1/forecast?latitude={LAT}&longitude={LON_WX}"
            "&hourly=wind_speed_10m,wind_gusts_10m,precipitation_probability,precipitation,cloud_cover,temperature_2m,weather_code,uv_index"
            "&daily=sunrise,sunset,uv_index_max&forecast_days=7&timezone=Asia%2FTaipei")
