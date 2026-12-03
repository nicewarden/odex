"""Monthly job-size update for the ODEX website (runs on GitHub Actions: .github/workflows/oews-monthly.yml; also at build time).
Reads the SOC codes from certmeta.json (jobs[].soc), asks the official BLS public API (api.bls.gov, U.S. government data, no key) for each
code's national employment (OEWS, latest annual estimate) and writes oews.json. Codes with no data are listed in the file, not guessed.
Only standard-library Python. Run from the site folder: python oews_update.py"""
import json, os, sys, time, urllib.request

HERE = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__))   # site folder (or assets/web at build time)
API = "https://api.bls.gov/publicAPI/v1/timeseries/data/"


def series(soc):   # OEWS national, all industries, employment
    return "OEUN" + "0000000" + "000000" + soc.replace("-", "") + "01"


def main():
    meta = json.load(open(os.path.join(HERE, "certmeta.json"), encoding="utf-8"))
    codes = sorted({j["soc"] for j in meta.get("jobs", []) if j.get("soc")})
    out_path = os.path.join(HERE, "oews.json")
    old = json.load(open(out_path, encoding="utf-8")) if os.path.exists(out_path) else {}
    emp, wage, year, missing = {}, {}, None, []
    # 11/29 (owner: "include a filter that orders them based on salary"): each request asks for employment (datatype 01) AND annual median
    # wage (datatype 13) of 12 occupations: 24 series, inside the v1 API's 25-per-request limit
    for i in range(0, len(codes), 12):
        batch = codes[i:i + 12]
        body = json.dumps({"seriesid": [series(c) for c in batch] + [series(c)[:-2] + "13" for c in batch]}).encode()
        req = urllib.request.Request(API, data=body, headers={"Content-Type": "application/json", "User-Agent": "ODEX-website-job-data/1.0"})
        d = json.load(urllib.request.urlopen(req, timeout=60))
        if d.get("status") != "REQUEST_SUCCEEDED": print("BLS:", d.get("status"), d.get("message")); break
        for s in d.get("Results", {}).get("series", []):
            sid = s["seriesID"]; soc = sid[17:19] + "-" + sid[19:23]
            pts = [p for p in s.get("data", []) if p.get("value", "-").replace(".", "").isdigit()]
            if sid.endswith("13"):
                if pts: wage[soc] = int(float(pts[0]["value"]))
            elif pts:
                emp[soc] = int(float(pts[0]["value"])); year = year or pts[0]["year"]
            else:
                missing.append(soc)
        time.sleep(2)
    # never lose data: a code the API didn't return this time (daily limit, outage) keeps its last value (11/29: a partial run had
    # overwritten 203 occupations with 84)
    emp = {**old.get("emp", {}), **emp}; wage = {**old.get("wage", {}), **wage}
    if not emp:   # API down: keep last month's numbers
        print("no data from BLS; oews.json unchanged"); return
    data = {"source": "U.S. Bureau of Labor Statistics, Occupational Employment and Wage Statistics (national, all industries)",
            "year": year, "checked": time.strftime("%Y-%m-%d"), "emp": emp, "wage": wage, "missing": sorted(missing)}
    changed = {k: v for k, v in data.items() if k != "checked"} != {k: v for k, v in old.items() if k != "checked"}
    json.dump(data, open(out_path, "w", encoding="utf-8"), indent=0)
    print(f"OEWS {year}: {len(emp)} occupations, missing {missing}; changed: {changed}")


if __name__ == "__main__":
    main()
