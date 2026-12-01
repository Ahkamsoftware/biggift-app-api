import os
import re

def find_alembic_heads(versions_dir):
    revisions = {}
    down_revisions = set()
    
    for filename in os.listdir(versions_dir):
        if filename.endswith(".py") and filename != "__init__.py":
            filepath = os.path.join(versions_dir, filename)
            with open(filepath, "r") as f:
                content = f.read()
                
                rev_match = re.search(r"revision: str = '([^']+)'", content)
                if not rev_match:
                    rev_match = re.search(r"revision = '([^']+)'", content)
                
                down_match = re.search(r"down_revision: Union\[str, Sequence\[str\], None\] = '([^']+)'", content)
                if not down_match:
                    down_match = re.search(r"down_revision = '([^']+)'", content)
                
                # Check for tuple/list down_revisions (merges)
                if not down_match:
                    multi_down_match = re.search(r"down_revision: Union\[str, Sequence\[str\], None\] = \(([^)]+)\)", content)
                    if multi_down_match:
                        # Extract all revisions from the tuple
                        items = re.findall(r"'([^']+)'", multi_down_match.group(1))
                        for item in items:
                            down_revisions.add(item)
                
                if rev_match:
                    rev = rev_match.group(1)
                    revisions[rev] = filename
                    if down_match:
                        down_revisions.add(down_match.group(1))

    heads = [rev for rev in revisions if rev not in down_revisions]
    return heads, revisions

if __name__ == "__main__":
    versions_path = r"e:\Developer\projects\client-projects\DEV\dev_biggift\alembic\versions"
    heads, all_revs = find_alembic_heads(versions_path)
    print(f"Total Revisions Found: {len(all_revs)}")
    print(f"Possible Heads Found: {heads}")
    for h in heads:
        print(f"Head {h} in file {all_revs[h]}")
