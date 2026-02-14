import os
import shutil
import subprocess

def create_bundle():
    print("Starting bundle process...")
    
    # Clean previous builds
    if os.path.exists("dist"):
        print("Cleaning old dist folder...")
        shutil.rmtree("dist")
    if os.path.exists("build"):
        print("Cleaning old build folder...")
        shutil.rmtree("build")
    
    # Build with PyInstaller
    print("Building executable with PyInstaller...")
    
    js_files = [
        "build_utils.js",
        "craft.js",
        "custom.js",
        "decodeHash.js",
        "loader.js",
        "load_ing.js",
        "load_item.js",
        "powders.js",
        "utils.js"
    ]
    
    # Build the command
    cmd = [
        "pyinstaller",
        "--onedir",
        "--windowed",
        "--add-data", "license;.",
        "--name", "WynnBuilderSearch",
        "--add-data", "node.exe;.",
        "--add-data", "data;data",  # Bundle the data folder
    ]
    
    # Add all JS files
    for js_file in js_files:
        cmd.extend(["--add-data", f"{js_file};."])
    
    # Add the main script
    cmd.append("wynnsearch.py")
    
    # Run PyInstaller
    result = subprocess.run(cmd, shell=True)
    
    if result.returncode != 0:
        print("Build failed!")
        return
    
    print("\nBuild successful!")
    print(f"Executable location: dist/WynnBuilder/WynnBuilder.exe")
    print("\nDistribution folder structure:")
    print("dist/WynnBuilder/")
    print("  ├── WynnBuilder.exe")
    print("  ├── _internal/")
    print("  ├── data/")
    print("  ├── *.js files")
    print("  ├── node.exe")
    print("  └── cached_builds/ (created at runtime)")
    
    # Create a README for distribution
    readme_content = """# WynnBuilder

## How to Run
Simply double-click WynnBuilder.exe

## Data Files
Your build data will be saved in the 'cached_builds' folder:
- cached_builds/builds/WynnBuilds.csv - Your main builds
- cached_builds/searched/WynnSearched.csv - Previously searched builds

You can share these CSV files with others or back them up.

## Sharing Your Data
To share your builds with someone else, just copy the entire WynnBuilder folder
(including the cached_builds directory with your CSV files).

# Yeah idk figure it out refresh might take a while especially the first time also GPL3 for the license license copy is found in _internal
"""
    
    with open("dist/WynnBuilderSearch/README.txt", "w") as f:
        f.write(readme_content)
    
    print("\nREADME.txt created in distribution folder")
    print("\nTo distribute: Zip the 'dist/WynnBuilder' folder")

if __name__ == "__main__":
    create_bundle()