import pymupdf as fitz, re, json, sys
def hasmask(d,x):
    try: s=d.xref_get_key(x,'SMask')[1]; return bool(s and s!='null')
    except Exception: return False
def extract(pdf, pages, minsize=11):
    d=fitz.open(pdf); out=[]
    for pn in pages:
        p=d[pn-1]
        try: tabs=p.find_tables().tables
        except Exception: tabs=[]
        D=p.get_text('dict')
        spans=[s for b in D['blocks'] for l in b.get('lines',[]) for s in l['spans'] if s['text'].strip()]
        titles=[s for s in spans if s['size']>=minsize and re.search(r'[A-Z]{3}',s['text']) and not re.search(r'Ref\.|RRP',s['text'])]
        imgs=[(i['xref'],fitz.Rect(i['bbox'])) for i in p.get_image_info(xrefs=True) if i['width']>=120 and hasmask(d,i['xref'])]
        for t in tabs:
            ex=t.extract()
            # split tables at header rows
            cur=None
            for r in ex:
                cells=[(c or '').replace('\n',' ').strip() for c in r]
                if cells and cells[0] in ('Ref.','Ref'):
                    cur=cells; continue
                if cur is None or not cells or not re.match(r'^[A-Z0-9][A-Z0-9/\-\.]{3,}$',cells[0]): 
                    # section title row inside table
                    if cells and cells[0] and not any(cells[1:]): cur_title=cells[0]
                    continue
                row={cur[i]:cells[i] for i in range(min(len(cur),len(cells))) if cur[i]}
                tb=t.bbox
                above=[s for s in titles if s['bbox'][3]<=tb[1]+2]
                title=max(above,key=lambda s:(s['bbox'][3],s['size']))['text'].strip() if above else ''
                # nearest product image (above table, overlapping x)
                best=None
                for x,ib in imgs:
                    if ib.y1<=tb[1]+5:
                        dd=tb[1]-ib.y1
                        if best is None or dd<best[0]: best=(dd,x)
                out.append({'page':pn,'title':title,'tbl':[round(v) for v in tb],'row':row,'img':best[1] if best else None})
    return out
if __name__=='__main__':
    a=sys.argv; rs=[]
    for part in a[2].split(','):
        lo,hi=part.split('-'); rs+=list(range(int(lo),int(hi)+1))
    r=extract(a[1],rs); json.dump(r,open(a[3],'w'),ensure_ascii=False,indent=0)
    for x in r: print(x['page'],'|',x['title'][:28],'|',list(x['row'].items())[:4],'| img',x['img'])
