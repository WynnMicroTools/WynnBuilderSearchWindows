import shutil
import sqlite3
# from selenium import webdriver
# from selenium.webdriver.support.ui import WebDriverWait
# from selenium.webdriver.support import expected_conditions as EC
# from selenium.common.exceptions import TimeoutException
# from selenium.webdriver.common.by import By
# from selenium.webdriver.chrome.options import Options
from multiprocessing import Pool
# from dotenv import load_dotenv
import csv
import os
import json 
import subprocess
# import json
import sys
from filelock import FileLock
import traceback
urls_to_remove = ['https://wynnbuilder.github.io/builder/', 
                  'https://wynnbuilder.github.io/builder/#CNG40w3w3w3w3w3whc81Y0GVGVGVGVGVG-p49G40w3w3w3w3w3wpc81Y0GVGVGVGVGVGVo49G40w3w3w3w3w3w3d81H0eFeFeFeFeFeFSY441W+W+W+W+W+W+c9IG40w3w3w3w3w3w7d81H0eFeFeFeFeFeFTYK0Sn5',
                  'https://wynnbuilder.github.io/builder/#4_-1+W+W+W+W+W+W9g91-1+W+W+W+W+W+W9d91-1+W+W+W+W+W+W9i9--1+W+W+W+W+W+W9a91-1+W+W+W+W+W+W9m91-1+W+W+W+W+W+W9m91-1+W+W+W+W+W+W9c91-1+W+W+W+W+W+W9n91-1+W+W+W+W+W+W9q9100000000001g000010036C',
                  ]
# load_dotenv()
def get_base_dir():
    """Get the directory where the executable or script is located"""
    if getattr(sys, 'frozen', False):
        # Running as compiled executable
        return os.path.dirname(sys.executable)
    else:
        # Running as script
        return os.path.dirname(os.path.abspath(__file__))
def get_internal_dir():
    execut = ""
    if getattr(sys, 'frozen', False):
        # Running as compiled executable
        execut =  os.path.dirname(os.path.join(sys.executable, "_internal"))
    else:
        # Running as script
        execut =  os.path.dirname(os.path.abspath(__file__))
    if execut.lower().endswith(".exe"):
        return os.path.join(BASE_DIR, "_internal")
    else:
        return BASE_DIR
# INTERNAL_DIR = get_internal_dir()
BASE_DIR = get_base_dir()
INTERNAL_DIR = get_internal_dir()
# print(f"INTERNAL_DIR: {INTERNAL_DIR}")
# print(f"BASE_DIR: {BASE_DIR}")
def linux_firefox_db_extraction(db_paths):
    history_copy = os.path.join(BASE_DIR, "history")
    wynn_urls = []
    count = 1
    for db_path in db_paths:
        print(f"Firefox db {count}/{len(db_paths)} searching...")
        count += 1
        shutil.copy2(db_path, history_copy)
        conn = sqlite3.connect(history_copy)
        cursor = conn.cursor()#table might be moz_places
        # cursor.execute("SELECT * FROM moz_places LIMIT 100")

        # cursor.execute("PRAGMA table_info(moz_places)")
        # # print(cursor.fetchall())
        # header_rows = cursor.fetchall()
        # header = []
        # for row in header_rows:
        #     header.append(row[1])
        # print(header)

        wynnbuilder_query = "SELECT DISTINCT url FROM moz_places WHERE url LIKE 'https://wynnbuilder.github.io/builder%'"
        cursor.execute(wynnbuilder_query)
        wynn_rows = cursor.fetchall()

        for row in wynn_rows:
            # if not (row[0] in wynn_urls):
            #     print(row)
                wynn_urls.append(row[0])
  
    static_wynn_urls = [url for url in wynn_urls if url not in urls_to_remove]
    
    return static_wynn_urls
def windows_chrome_db_extraction(db_paths):
    history_copy = os.path.join(BASE_DIR, "history")
    
    wynn_urls = []
    count = 1
    for db_path in db_paths:
        print(f"Chrome db {count}/{len(db_paths)} searching...")
        count += 1
        shutil.copy2(db_path, history_copy)
        conn = sqlite3.connect(history_copy)
        cursor = conn.cursor()#table might be moz_places
        # cursor.execute("SELECT * FROM moz_places LIMIT 100")

        # cursor.execute("PRAGMA table_info(moz_places)")
        # # print(cursor.fetchall())
        # header_rows = cursor.fetchall()
        # header = []
        # for row in header_rows:
        #     header.append(row[1])
        # print(header)

        wynnbuilder_query = "SELECT DISTINCT url FROM urls WHERE url LIKE 'https://wynnbuilder.github.io/builder%'"
        cursor.execute(wynnbuilder_query)
        wynn_rows = cursor.fetchall()

        for row in wynn_rows:
            # if not (row[0] in wynn_urls):
            #     print(row)
                wynn_urls.append(row[0])
    # print(f'Pre removal len: {len(wynn_urls)}')
    static_wynn_urls = [url for url in wynn_urls if url not in urls_to_remove]
    # print(f'Post removal len: {len(static_wynn_urls)}')
    return static_wynn_urls
# count = 0
def windows_opera_db_extraction(db_paths):
    history_copy = os.path.join(BASE_DIR, "history")
    
    wynn_urls = []
    count = 1
    for db_path in db_paths:
        print(f"Opera db {count}/{len(db_paths)} searching...")
        count += 1
        shutil.copy2(db_path, history_copy)
        conn = sqlite3.connect(history_copy)
        cursor = conn.cursor()#table might be moz_places
        # print("===== OperaGX ========")
        # cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
        # tables = cursor.fetchall()
        # for row in tables:
        #     print(row)
        # print("==== urls list =====")
        # cursor.execute("SELECT * FROM urls LIMIT 100")
        # oper_urls = cursor.fetchall()
        # for row in oper_urls:
        #     print(row)
        # # print(cursor.fetchall())
        # print("===== url col values ======")
        # cursor.execute("PRAGMA table_info(urls)")
        # oper_urls_cols = cursor.fetchall()
        # for row in oper_urls_cols:
        #     print(row)
        
        # header_rows = cursor.fetchall()
        # header = []
        # for row in header_rows:
        #     header.append(row[1])
        # print(header)

        wynnbuilder_query = "SELECT DISTINCT url FROM urls WHERE url LIKE 'https://wynnbuilder.github.io/builder%'"
        cursor.execute(wynnbuilder_query)
        wynn_rows = cursor.fetchall()

        for row in wynn_rows:
            # if not (row[0] in wynn_urls):
            #     print(row)
                wynn_urls.append(row[0])
    # print(f'Pre removal len: {len(wynn_urls)}')
    static_wynn_urls = [url for url in wynn_urls if url not in urls_to_remove]
    # print(f'Post removal len: {len(static_wynn_urls)}')
    return static_wynn_urls


def items_present_urls(url):
    urls = [url]
    filename = os.path.join(BASE_DIR, "cached_builds/builds/WynnBuilds.csv")
    also_searched = os.path.join(BASE_DIR, "cached_builds/searched/WynnSearched.csv")

    

    try:
        # Connect to website
        # url = wynn_urls[1]  # Replace with your URL
        # driver.get(url)
        # print(f"Connected to {urls}")
        with open(filename, 'r', newline='') as f:
                reader = csv.reader(f)
                headers = next(reader)
                url_pos = headers.index("url")
        # Wait for alert to appear and accept it
        
        
        
        # csv_row = [helmet, chestplate, leggings, boots, ring1, ring2, bracelet, necklace, weapon, url]
        result = subprocess.run(
            [os.path.join(INTERNAL_DIR, 'node.exe'), os.path.join(INTERNAL_DIR, 'decodeHash.js')] + urls,  # Node script path
            cwd=INTERNAL_DIR,
            capture_output=True,    # Capture stdout and stderr
            text=True,               # Return stdout as string
            creationflags=subprocess.CREATE_NO_WINDOW
        )
        
        if result.stderr:
            # print(urls[0])
            # print(f"stdout: {result.stdout}")
            print(f"stderr: {result.stderr}")    
            # return result
        # Read stdout
        # print(urls)
        output = result.stdout.strip()
        # print("========= output ============ ")
        # print(output)
        # Convert JSON string to Python object
        # print(f"output: {output}")
        csv_rows = json.loads(output)
        # csv_rows = []
        lock_file = filename + ".lock"
        lock = FileLock(lock_file)
        seen_rows = set() 
            # row_tuple = tuple(csv_row[i] for i in range(len(csv_row)) if i != url_pos)
            # Check if this row already exists (ignoring 'url')
        with lock:
        # Open the CSV file and read its contents while holding the lock
            with open(filename, 'r', newline='') as f:
                reader = csv.reader(f)
                next(reader)  # Skip the header row
                # Get the position of the 'url' column

                # Add each row to the seen_rows set excluding the 'url' column
                for row in reader:
                    # Create a tuple of the row excluding the 'url' column
                    # row_tuple = tuple(row[i] for i in range(len(row)) if i != url_pos)
                    row_tuple = normalize_row(row, exclude_index=url_pos)
                    seen_rows.add(row_tuple)

            # Create a tuple for the current row (excluding the 'url' column) *inside the lock*
            # row_tuple = tuple(csv_row[i] for i in range(len(csv_row)) if i != url_pos)
            new_rows = []
            duplicate_rows = []
            for csv_row in csv_rows:
            # Check if the row already exists in the seen_rows set
                # row_tuple = tuple(csv_row[i] for i in range(len(csv_row)) if i != url_pos)
                row_tuple = normalize_row(csv_row, exclude_index=url_pos)
                if row_tuple not in seen_rows:
                    new_rows.append(csv_row)
                    seen_rows.add(row_tuple)
                else:
                    duplicate_rows.append(csv_row)
                    # If the row is new (not a duplicate), append it to the main CSV file
            if new_rows:
                with open(filename, 'a', newline='') as f:
                    writer = csv.writer(f)
                    writer.writerows(new_rows)
            
            # Write all duplicate rows at once
            if duplicate_rows:
                with open(also_searched, 'a', newline='') as f:
                    writer = csv.writer(f)
                    writer.writerows(duplicate_rows)
            
    except Exception as e:
        # print(f'Exception with url: {url}')
        print(f'Exception: {e}')
        traceback.print_exc()
        # pass
    
            # print("\nBrowser closed")
            # if "HEADLESS" in os.environ:
            #     del os.environ["HEADLESS"]
    # os.environ["HEADLESS"] = "true"
def recursive_history_search(base_path, filename):
    files = os.listdir(base_path)
    paths = []
    if filename in files:
        return [os.path.join(base_path, filename)]
    for folder in files:
        folder_path = os.path.join(base_path, folder)
        if os.path.isdir(folder_path):
            paths += recursive_history_search(folder_path, filename)
    return paths
def normalize_row(row, exclude_index=None):
    """Normalize a row by converting empty/null values to empty strings"""
    normalized = []
    for i, cell in enumerate(row):
        if exclude_index is not None and i == exclude_index:
            continue
        # Normalize: None, 'null', empty string all become ''
        if cell is None or cell == 'null' or cell == 'NULL':
            normalized.append('')
        else:
            normalized.append(str(cell).strip())
    return tuple(normalized)
def main():
    print(f"INTERNAL_DIR: {INTERNAL_DIR}")
    print(f"BASE_DIR: {BASE_DIR}")
    def ensure_data_dirs():
        """Create data directories if they don't exist"""
        os.makedirs(os.path.join(BASE_DIR, "cached_builds/builds"), exist_ok=True)
        os.makedirs(os.path.join(BASE_DIR, "cached_builds/searched"), exist_ok=True)

    # Call this at the start
    ensure_data_dirs()
    username = os.environ['USERNAME']
    chrome_history_path = fr"C:\Users\{username}\AppData\Local\Google\Chrome\User Data"
    firefox_history_path = fr"C:\Users\{username}\AppData\Roaming\Mozilla\Firefox\Profiles"
    opera_history_path = fr"C:\Users\{username}\AppData\Roaming\Opera Software"
    
    # chrome_db_paths = [os.path.join(chrome_history_path, profile_path, "History") for profile_path\
    #                     in os.listdir(chrome_history_path) if os.path.isdir(os.path.join(chrome_history_path, profile_path)) \
    #                     and "History" in os.listdir(os.path.join(chrome_history_path, profile_path))]
    # firefox_db_paths = [os.path.join(firefox_history_path, profile_path, "places.sqlite") for profile_path\
    #                     in os.listdir(firefox_history_path) if os.path.isdir(os.path.join(firefox_history_path, profile_path))\
    #                     and "places.sqlite" in os.listdir(os.path.join(firefox_history_path, profile_path))]

    wynn_urls = []
    if os.path.isdir(chrome_history_path):
        chrome_db_paths = recursive_history_search(chrome_history_path, "History")
        print(f"chrome_db_paths: {chrome_db_paths}")
        if len(chrome_db_paths) > 0:
            chrome_wynn_urls = windows_chrome_db_extraction(chrome_db_paths)
            print(f"Urls found in Chrome: {len(chrome_wynn_urls)}")
            wynn_urls += chrome_wynn_urls
    else:
        print("Chrome not found")
    if os.path.isdir(firefox_history_path):
        firefox_db_paths = recursive_history_search(firefox_history_path, "places.sqlite")
        print(f"firefox_db_paths: {firefox_db_paths}")
        if len(firefox_db_paths) > 0:
            firefox_wynn_urls = linux_firefox_db_extraction(firefox_db_paths)
            firefox_wynn_urls = [url for url in firefox_wynn_urls if url not in wynn_urls]
            print(f"Unique urls found in firefox: {len(firefox_wynn_urls)}")
            wynn_urls = wynn_urls + firefox_wynn_urls
    else:
        print("Firefox not found")
    if os.path.isdir(opera_history_path):
        opera_db_paths = recursive_history_search(opera_history_path, "History")
        if len(opera_db_paths) > 0:
            print(f"opera_db_paths: {opera_db_paths}")
            opera_wynn_urls = windows_opera_db_extraction(opera_db_paths)
            opera_wynn_urls = [url for url in opera_wynn_urls if url not in wynn_urls]
            print(f"Unique urls found in Opera: {len(opera_wynn_urls)}")
            wynn_urls += opera_wynn_urls
    else:
        print("Opera not found")
    
    print(f"Total Urls: {len(wynn_urls)}")
    
    headers = ['helmet', 'chestplate', 'leggings', 'boots', 'ring1', 'ring2', 'bracelet', 'necklace','weapon', "class", 'url']
    filename = os.path.join(BASE_DIR, "cached_builds/builds/WynnBuilds.csv")
    also_searched = os.path.join(BASE_DIR, "cached_builds/searched/WynnSearched.csv")
    builds = os.path.join(BASE_DIR,"cached_builds/builds")
    searched = os.path.join(BASE_DIR,"cached_builds/searched")
    file_exists = os.path.isfile(filename)
    is_empty = os.stat(filename).st_size == 0 if file_exists else True

    
    if not file_exists or is_empty:
        with open(filename, 'a', newline='') as f:
            writer = csv.writer(f)
            writer.writerow(headers)
    also_file_exists = os.path.isfile(filename)
    also_is_empty = os.stat(filename).st_size == 0 if file_exists else True
    if not also_file_exists or also_is_empty:
        with open(also_searched, 'a', newline='') as f:
            writer = csv.writer(f)
            writer.writerow(headers)
    for build_file in os.listdir(builds):
        build_path = os.path.join(builds, build_file)
        with (open(build_path, 'r', newline='') as f):
            reader = csv.reader(f)
            next(reader)
            # print(reader)
            url_pos = headers.index("url")
            # try:
            searched_urls = [row[url_pos] for row in reader]
            wynn_urls = [url for url in wynn_urls if url not in searched_urls]
    for searched_file in os.listdir(searched):
        searched_path = os.path.join(searched, searched_file)
        with (open(searched_path, 'r', newline='') as f):
            reader = csv.reader(f)
            next(reader)
            url_pos = headers.index("url")
            searched_urls = [row[url_pos] for row in reader]
            wynn_urls = [url for url in wynn_urls if url not in searched_urls]
    max_processes = max(1, os.cpu_count() - 3)
    print(f"Max_processes: {max_processes}")
    # print(max_processes)
    with Pool(max_processes) as pool:
        pool.map(items_present_urls, wynn_urls)
    # for url in wynn_urls:
def run():
    try:
        main()
        return 0
    except:
        return 1
    # items_present_urls(wynn_urls)
    # sub_wynn_urls = []
    # def split_into_n_sections(lst, n):
    #     k, m = divmod(len(lst), n)
    #     return [
    #         lst[i*k + min(i, m):(i+1)*k + min(i+1, m)]
    #         for i in range(n)
    #     ]
    # sub_wynn_urls = split_into_n_sections(wynn_urls, max_processes)
    # for section in sub_wynn_urls:
    #     items_present_urls(section)
    # for url in wynn_urls:
    #     items_present_urls(url)
    
# if __name__ == '__main__':
#     main()

