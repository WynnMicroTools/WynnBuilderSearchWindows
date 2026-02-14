import tkinter as tk
from tkinter import messagebox
import csv
import os
import sys
import subprocess
import threading
import wynnsearchgenerate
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


# BASE_DIR = get_base_dir()
# Function to match search terms in a row
def match_search(search_terms, row):
    incomplete_items = [""]
    if not include_incomplete.get():
        for item in row:
            if item.lower() in incomplete_items:
                return False
    
    # Check if each search term appears in at least one cell of the row
    for term in search_terms:
        filtered_term = term.lower()
        found = False
        for cell in row:
            if filtered_term in cell.lower():  # Case-insensitive search within each cell
                found = True
                break
        if not found:
            return False
    return True

# Function to search and display results
def perform_search():
    # Get search terms from entry widgets
    search_terms = []
    for entry in entries:
        term = entry.get().strip()
        if term:
            search_terms.append(term.lower())  # Add search term (lowercase for case-insensitive matching)
    
    # Check if we have any search terms entered
    if not search_terms:
        messagebox.showwarning("Input Error", "Please enter at least one search term.")
        return
    
    # Clear previous results ONCE before the loop
    results_text.delete(1.0, tk.END)
    
    # Open the CSV file and filter rows based on the search terms
    exact_match_results = []
    build_path = os.path.join(BASE_DIR, "cached_builds/builds")
    
    # Check if duplicates should be included
    if include_duplicates.get():
        searched_path = os.path.join(BASE_DIR, "cached_builds/searched")
        directories = [build_path, searched_path]
    else:
        directories = [build_path]
    
    # Check if incomplete builds should be included
    # (You'll need to define what makes a build "incomplete")
    
    for directory in directories:
        if not os.path.exists(directory):
            continue
            
        for file in os.listdir(directory):
            filename = os.path.join(directory, file)
            
            # Skip if not a file
            if not os.path.isfile(filename):
                continue
                
            try:
                with open(filename, 'r', newline='') as f:
                    reader = csv.reader(f)
                    next(reader)  # Skip header row
                    for row in reader:
                        if match_search(search_terms=search_terms, row=row):
                            exact_match_results.append(row)
            
            except Exception as e:
                messagebox.showerror("File Error", f"Error reading file {filename}: {str(e)}")
    
    # Display results in the text box AFTER collecting all results
    if exact_match_results:
        results_text.insert(tk.END, f"Found {len(exact_match_results)} result(s):\n\n")
        for result in exact_match_results:
            for r in result:
                results_text.insert(tk.END, f"{r}\n")
            results_text.insert(tk.END, "\n---\n\n")  # Separator between results
    else:
        results_text.insert(tk.END, "No matches found.")
def run_search_generator_thread():
    """Run the search generator in a separate thread"""
    # Update UI to show running status
    status_label.config(text="Status: Running... may take a while", fg="orange")
    run_button.config(state="disabled")
    root.update()
    # print(f"BaseDir: {BASE_DIR}")
    # print(f"wynnsearch: {os.path.join(BASE_DIR, "wynnsearchgenerate.py")}")
    try:
        # venv_python = os.path.join(os.path.dirname(sys.executable), "python")
        # result = subprocess.run([venv_python, os.path.join(BASE_DIR, "wynnsearchgenerate.py")], 
        #                       capture_output=True, 
        #                       text=True)
        result = wynnsearchgenerate.run()
        # Update status based on result
        if result == 0:
            status_label.config(text="Status: Complete", fg="green")
        else:
            status_label.config(text="Status: Error", fg="red")
            # if result:
            messagebox.showerror("Script Error")
    except Exception as e:
        status_label.config(text="Status: Error", fg="red")
        messagebox.showerror("Error", f"Failed to run script: {str(e)}")
    finally:
        run_button.config(state="normal")
def run_search_generator():
    """Start the search generator in a background thread"""
    thread = threading.Thread(target=run_search_generator_thread, daemon=True)
    thread.start()
# Setup main window
import multiprocessing
if __name__ == '__main__':
    BASE_DIR = get_base_dir()
    INTERNAL_DIR = get_internal_dir()
    multiprocessing.freeze_support()
    root = tk.Tk()
    root.title("Wynn Search Tools")


    include_duplicates = tk.BooleanVar(value=False)
    duplicate_check_button = tk.Checkbutton(root, text="Duplicates ", variable=include_duplicates)
    duplicate_check_button.grid(row=0, column=0, padx=10, pady=5, sticky="w")
    include_incomplete = tk.BooleanVar(value=False)
    incomplete_check_button = tk.Checkbutton(root, text="Incomplete", variable=include_incomplete)
    incomplete_check_button.grid(row=0, column=1, padx=10, pady=5, sticky="w")
    run_button = tk.Button(root, text="Refresh", command=run_search_generator)
    run_button.grid(row=0, column=2, padx=10, pady=5, sticky="w")
    status_label = tk.Label(root, text="Status: Idle", fg="gray")
    status_label.grid(row=0, column=3, padx=10, pady=5, sticky="w")
    # # Label for file input
    # tk.Label(root, text="Enter CSV File Path:").grid(row=0, column=0, padx=10, pady=5)

    # # CSV file path entry
    # filename = tk.Entry(root, width=40)
    # filename.grid(row=0, column=1, padx=10, pady=5)

    # Create entry fields for search terms (up to 9)
    entries = []
    for i in range(8):
        tk.Label(root, text=f"Search Term {i + 1}:").grid(row=i + 1, column=0, padx=10, pady=5)
        entry = tk.Entry(root, width=40)
        entry.grid(row=i + 1, column=1, padx=10, pady=5)
        entries.append(entry)

    # Search button
    search_button = tk.Button(root, text="Search", command=perform_search)
    search_button.grid(row=10, column=0, columnspan=2, pady=10)

    # Text box to display results
    results_text = tk.Text(root, height=20, width=50)
    results_text.grid(row=11, column=0, columnspan=4, padx=10, pady=5)

    # Start the main loop
    root.mainloop()
