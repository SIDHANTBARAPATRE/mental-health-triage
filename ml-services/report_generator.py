import io, textwrap
from collections import Counter
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
import matplotlib.gridspec as gridspec

BG="#0d1117"; PBG="#161b22"; DARK="#30363d"
RED="#ff4b4b"; ORG="#ff9933"; YEL="#ffd700"
GRN="#39d353"; BLU="#58a6ff"; PUR="#bc8cff"
CYN="#79c0ff"; WHT="#e6edf3"; GRY="#8b949e"

def generate_report_png(SESSION: dict) -> bytes:
    olq_sc  = SESSION["olq_scores"]
    ba_sum  = SESSION.get("ba_groq", {})
    ba_det  = SESSION.get("ba_assessment", {})
    wat_a   = SESSION.get("wat_assessment", {})
    name    = SESSION.get("subject_name", "Cadet")

    oa       = {k: np.mean(v)*10 for k,v in olq_sc.items() if v}
    all_vals = [v for vl in olq_sc.values() for v in vl]
    avg_olq  = np.mean(all_vals)*10 if all_vals else 50
    ba_ratio = ba_sum.get("overall_approach_score",5)/10
    composite= avg_olq*0.70 + ba_ratio*100*0.30

    if composite>=78:   rdns,rcol="HIGH READINESS",     GRN
    elif composite>=62: rdns,rcol="MODERATE READINESS", YEL
    elif composite>=47: rdns,rcol="DEVELOPING",          ORG
    else:               rdns,rcol="FOUNDATIONAL",        RED

    top3  = sorted(oa.items(),key=lambda x:-x[1])[:3]
    weak3 = sorted(oa.items(),key=lambda x: x[1])[:3]
    tat_sc= [t["assessment"].get("overall_score",5)*10 for t in SESSION.get("tat",[])]
    srt_sc= [s["assessment"].get("overall_score",5)*10 for s in SESSION.get("srt",[])]

    fig = plt.figure(figsize=(26,20), facecolor=BG)
    fig.suptitle(
        f"BAE ENGINE v3.0  —  BEHAVIOURAL ACTIVATION REPORT  (Groq AI)\n"
        f"{name}  |  Target: {SESSION.get('target','')}  |  "
        f"Attempt: {SESSION.get('attempt','')}  |  {SESSION.get('timestamp','')}",
        fontsize=12.5, fontweight="bold", color=WHT, y=0.998
    )
    gs = gridspec.GridSpec(4,3,figure=fig,left=0.04,right=0.97,
                           top=0.96,bottom=0.03,wspace=0.38,hspace=0.52)

    # P1: OLQ Radar
    r_olqs=["Initiative","Decision Making","Leadership","Resilience",
             "Integrity","Communication","Adaptability","Courage"]
    r_vals=[min(100,max(8,oa.get(o,50))) for o in r_olqs]
    n=len(r_olqs)
    angles=np.linspace(0,2*np.pi,n,endpoint=False).tolist(); angles+=angles[:1]
    rv=r_vals+r_vals[:1]
    ax1=fig.add_subplot(gs[0,0],polar=True); ax1.set_facecolor(PBG)
    ax1.plot(angles,rv,color=CYN,lw=2.5,zorder=3)
    ax1.fill(angles,rv,color=CYN,alpha=0.18,zorder=2)
    for ring in [25,50,75,100]:
        ax1.plot(angles,[ring]*(n+1),color=DARK,lw=0.8,ls="--")
    ax1.set_xticks(angles[:-1]); ax1.set_xticklabels(r_olqs,color=WHT,fontsize=8,fontweight="bold")
    ax1.set_ylim(0,110); ax1.set_yticks([]); ax1.spines["polar"].set_color(DARK)
    ax1.grid(color=DARK,lw=0.5)
    ax1.set_title("OLQ RADAR",color=WHT,fontsize=10,fontweight="bold",pad=18)
    for ang,val in zip(angles[:-1],r_vals):
        c=GRN if val>=70 else(YEL if val>=45 else RED)
        ax1.annotate(f"{int(val)}",xy=(ang,val),xytext=(ang,val+9),color=c,fontsize=7.5,fontweight="bold",ha="center")

    # P2: OLQ Bars
    ax2=fig.add_subplot(gs[0,1:]); ax2.set_facecolor(PBG)
    on=list(oa.keys()) if oa else ["No data"]; ov=[oa.get(k,0) for k in on]
    bc=[GRN if v>=70 else(YEL if v>=50 else(ORG if v>=35 else RED)) for v in ov]
    yp=np.arange(len(on))
    b2=ax2.barh(yp,ov,color=bc,edgecolor="none",height=0.6)
    ax2.set_yticks(yp); ax2.set_yticklabels(on,color=WHT,fontsize=9)
    ax2.set_xlim(0,115); ax2.axvline(60,color=DARK,lw=1.2,ls="--")
    ax2.text(61,len(on)-0.5,"threshold",color=GRY,fontsize=7.5)
    for bar_,val in zip(b2,ov):
        ax2.text(val+1.5,bar_.get_y()+bar_.get_height()/2,f"{int(val)}",va="center",color=WHT,fontsize=8.5,fontweight="bold")
    ax2.set_title("ALL OLQ SCORES — AI ASSESSED",color=WHT,fontsize=10,fontweight="bold",pad=10)
    ax2.tick_params(colors=GRY,labelsize=8.5)
    for sp in ax2.spines.values(): sp.set_color(DARK)
    lp=[mpatches.Patch(color=GRN,label="Strong ≥70"),mpatches.Patch(color=YEL,label="Healthy 50-69"),
        mpatches.Patch(color=ORG,label="Building 35-49"),mpatches.Patch(color=RED,label="Low <35")]
    ax2.legend(handles=lp,loc="lower right",facecolor=BG,labelcolor=WHT,fontsize=8)

    # P3: TAT timeline
    ax3=fig.add_subplot(gs[1,0:2]); ax3.set_facecolor(PBG)
    if tat_sc:
        x=list(range(1,len(tat_sc)+1))
        ax3.plot(x,tat_sc,color=BLU,lw=2.5,marker="o",markersize=7,zorder=3)
        ax3.fill_between(x,tat_sc,alpha=0.15,color=BLU)
        for xi,yi in zip(x,tat_sc):
            c=GRN if yi>=70 else(YEL if yi>=50 else RED)
            ax3.annotate(f"{int(yi)}",(xi,yi),textcoords="offset points",xytext=(0,9),ha="center",color=c,fontsize=8.5,fontweight="bold")
        ax3.axhline(60,color=DARK,lw=1,ls="--")
        ax3.set_xlim(0.5,len(tat_sc)+0.5)
    ax3.set_ylim(0,115)
    ax3.set_title("TAT STORY SCORES — PICTURE BY PICTURE",color=WHT,fontsize=10,fontweight="bold",pad=10)
    ax3.set_xlabel("Picture Number",color=GRY,fontsize=9); ax3.set_ylabel("AI Score (0–100)",color=GRY,fontsize=9)
    ax3.tick_params(colors=WHT,labelsize=8.5)
    for sp in ax3.spines.values(): sp.set_color(DARK)

    # P4: BA Donut
    ax4=fig.add_subplot(gs[1,2]); ax4.set_facecolor(PBG); ax4.axis("off")
    ax4.set_title("BA: APPROACH vs AVOIDANCE",color=WHT,fontsize=10,fontweight="bold",pad=10)
    ac2=ba_sum.get("approach_count",0); vc2=ba_sum.get("avoidance_count",0); nc2=ba_sum.get("neutral_count",0)
    sizes=[max(0.01,ac2),max(0.01,vc2),max(0.01,nc2)]
    wp={"width":0.5,"edgecolor":BG,"linewidth":2}
    p_ax=fig.add_axes([0.703,0.518,0.23,0.22]); p_ax.set_facecolor(PBG)
    wedges,_=p_ax.pie(sizes,colors=[GRN,RED,YEL],wedgeprops=wp,startangle=90,counterclock=False)
    p_ax.text(0,0,f"{int(ba_ratio*100)}%\nApproach",ha="center",va="center",color=WHT,fontsize=10,fontweight="bold")
    p_ax.legend(wedges,[f"Approach\n{ac2}",f"Avoidance\n{vc2}",f"Neutral\n{nc2}"],
                loc="lower center",bbox_to_anchor=(0.5,-0.22),ncol=3,facecolor=BG,labelcolor=WHT,fontsize=7.5,framealpha=0.6)
    d_ax=fig.add_axes([0.705,0.458,0.24,0.065]); d_ax.set_facecolor(PBG); d_ax.axis("off")
    yd=0.85
    for did,dv in sorted(ba_det.items()):
        if not isinstance(dv, dict): continue
        o=dv.get("orientation","neutral")
        c=GRN if o=="approach" else(RED if o=="avoidance" else YEL)
        mk="▲" if o=="approach" else("▼" if o=="avoidance" else "◆")
        d_ax.text(0.02,yd,f"{mk} [{did}] {dv.get('pattern',did)}",color=c,fontsize=8,transform=d_ax.transAxes); yd-=0.22

    # P5: WAT bars
    ax5=fig.add_subplot(gs[2,0]); ax5.set_facecolor(PBG); ax5.axis("off")
    ax5.set_title("WAT — AI ANALYSIS",color=WHT,fontsize=10,fontweight="bold",pad=10)
    wdims=["Overall\nPositivity","Approach\nTendency","Emotional\nStability","Stress\nReframing"]
    wkeys=["overall_positivity","approach_tendency","emotional_stability","stress_word_reframing"]
    wvals=[wat_a.get(k,5)*10 for k in wkeys]
    wcols=[GRN if v>=70 else(YEL if v>=50 else(ORG if v>=35 else RED)) for v in wvals]
    w_ax=fig.add_axes([0.055,0.31,0.27,0.155]); w_ax.set_facecolor(PBG)
    wb=w_ax.bar(wdims,wvals,color=wcols,edgecolor="none",width=0.55)
    w_ax.set_ylim(0,115); w_ax.axhline(60,color=DARK,lw=1,ls="--")
    for b_,v in zip(wb,wvals):
        w_ax.text(b_.get_x()+b_.get_width()/2,v+2,f"{int(v)}%",ha="center",color=WHT,fontsize=8.5,fontweight="bold")
    w_ax.tick_params(colors=WHT,labelsize=7.5)
    for sp in w_ax.spines.values(): sp.set_color(DARK)
    n_ax=fig.add_axes([0.04,0.268,0.30,0.048]); n_ax.set_facecolor(PBG); n_ax.axis("off")
    for li,line in enumerate(textwrap.wrap(wat_a.get("assessor_note",""),46)):
        n_ax.text(0.02,0.85-li*0.38,line,color=GRY,fontsize=7.5,transform=n_ax.transAxes)

    # P6: SRT bars
    ax6=fig.add_subplot(gs[2,1]); ax6.set_facecolor(PBG); ax6.axis("off")
    ax6.set_title("SRT PERFORMANCE",color=WHT,fontsize=10,fontweight="bold",pad=10)
    if srt_sc:
        s_ax=fig.add_axes([0.395,0.31,0.27,0.155]); s_ax.set_facecolor(PBG)
        sx=list(range(1,len(srt_sc)+1))
        sc_=[GRN if v>=70 else(YEL if v>=50 else RED) for v in srt_sc]
        s_ax.bar(sx,srt_sc,color=sc_,edgecolor="none",width=0.7)
        s_ax.axhline(60,color=DARK,lw=1,ls="--")
        s_ax.set_ylim(0,115); s_ax.set_xlabel("Situation #",color=GRY,fontsize=8)
        s_ax.tick_params(colors=WHT,labelsize=7.5)
        for sp in s_ax.spines.values(): sp.set_color(DARK)
        s_ax.set_title(f"Avg: {np.mean(srt_sc):.0f}%",color=WHT,fontsize=8.5,pad=4)

    # P7: BA Prescription
    ax7=fig.add_subplot(gs[2,2]); ax7.set_facecolor(PBG); ax7.axis("off")
    ax7.set_title("BA PRESCRIPTION",color=WHT,fontsize=10,fontweight="bold",pad=10)
    lines_ba=[(f"Approach Score: {int(ba_ratio*100)}%",CYN),("",WHT),("PRESCRIPTION:",YEL)]
    for line in textwrap.wrap(ba_sum.get("ba_prescription",""),42):
        lines_ba.append((line,WHT))
    lines_ba.extend([("",WHT),("ASSESSOR NOTE:",YEL)])
    for line in textwrap.wrap(ba_sum.get("assessor_note",""),42):
        lines_ba.append((line,GRY))
    y_p=0.92
    for txt,col in lines_ba:
        ax7.text(0.04,y_p,txt,color=col,fontsize=8.2,transform=ax7.transAxes); y_p-=0.085

    # P8: Development Targets
    ax8=fig.add_subplot(gs[3,0:2]); ax8.set_facecolor(PBG); ax8.axis("off")
    ax8.set_title("OLQ DEVELOPMENT TARGETS",color=WHT,fontsize=10,fontweight="bold",pad=10)
    c1=c2=0.88
    ax8.text(0.03,c1+0.07,"TOP STRENGTHS",color=GRN,fontsize=9,fontweight="bold",transform=ax8.transAxes)
    ax8.text(0.53,c2+0.07,"PRIORITY DEVELOPMENT",color=ORG,fontsize=9,fontweight="bold",transform=ax8.transAxes)
    for nm,sc_ in top3:
        bg_="█"*int(sc_/10)+"░"*(10-int(sc_/10))
        ax8.text(0.03,c1,f"{nm:<22}  {int(sc_):>3}%  {bg_}",color=GRN,fontsize=8.5,transform=ax8.transAxes,fontfamily="monospace"); c1-=0.15
    for nm,sc_ in weak3:
        bg_="█"*int(sc_/10)+"░"*(10-int(sc_/10))
        ax8.text(0.53,c2,f"{nm:<22}  {int(sc_):>3}%  {bg_}",color=ORG,fontsize=8.5,transform=ax8.transAxes,fontfamily="monospace"); c2-=0.15
    all_s=[]; all_d=[]
    for item in SESSION.get("tat",[])+SESSION.get("srt",[]):
        all_s.extend(item["assessment"].get("strengths",[]))
        all_d.extend(item["assessment"].get("development_areas",[]))
    top_ts=[s for s,_ in Counter(all_s).most_common(3)]
    top_td=[d for d,_ in Counter(all_d).most_common(3)]
    ax8.text(0.03,0.20,"RECURRING STRENGTHS (AI):",color=GRN,fontsize=8.5,fontweight="bold",transform=ax8.transAxes)
    ax8.text(0.03,0.10," · ".join(top_ts) if top_ts else "See individual scores",color=WHT,fontsize=8,transform=ax8.transAxes)
    ax8.text(0.53,0.20,"RECURRING DEVELOPMENT (AI):",color=ORG,fontsize=8.5,fontweight="bold",transform=ax8.transAxes)
    ax8.text(0.53,0.10," · ".join(top_td) if top_td else "See individual scores",color=WHT,fontsize=8,transform=ax8.transAxes)

    # P9: Composite Gauge
    ax9=fig.add_subplot(gs[3,2]); ax9.set_facecolor(PBG); ax9.axis("off")
    ax9.set_title("COMPOSITE READINESS",color=WHT,fontsize=10,fontweight="bold",pad=10)
    gauge=fig.add_axes([0.703,0.048,0.25,0.19]); gauge.set_facecolor(PBG)
    theta=np.linspace(np.pi,0,200)
    for lo,hi,c in [(0,.35,RED),(.35,.50,ORG),(.50,.78,YEL),(.78,1.,GRN)]:
        seg=theta[int(lo*200):int(hi*200)+1]
        gauge.fill_between(np.cos(seg),0,np.sin(seg),alpha=0.85,color=c)
    na=np.pi*(1-composite/100)
    gauge.annotate("",xy=(np.cos(na)*0.82,np.sin(na)*0.82),xytext=(0,0),
                   arrowprops=dict(arrowstyle="->",color=WHT,lw=2.5))
    gauge.set_xlim(-1.1,1.1); gauge.set_ylim(-0.18,1.1); gauge.axis("off")
    gauge.text(0,-0.10,f"{int(composite)}%",ha="center",color=WHT,fontsize=15,fontweight="bold")
    gauge.text(0,-0.25,rdns,ha="center",color=rcol,fontsize=9,fontweight="bold")
    s_ax=fig.add_axes([0.70,0.033,0.26,0.10]); s_ax.set_facecolor(PBG); s_ax.axis("off")
    for ri,(lbl,val,col) in enumerate([
        ("SSB OLQ Avg",f"{avg_olq:.0f}/100",GRN if avg_olq>=65 else YEL if avg_olq>=45 else RED),
        ("BA Approach",f"{int(ba_ratio*100)}%",GRN if ba_ratio>=0.7 else YEL if ba_ratio>=0.4 else RED),
        ("Composite",f"{int(composite)}/100",rcol),
        ("Readiness",rdns,rcol),
        ("AI Engine","Groq LLaMA-3 8B",PUR)]):
        yr=0.90-ri*0.21
        s_ax.text(0.02,yr,f"{lbl}:",color=GRY,fontsize=8,transform=s_ax.transAxes)
        s_ax.text(0.52,yr,val,color=col,fontsize=8,fontweight="bold",transform=s_ax.transAxes)

    buf=io.BytesIO()
    plt.savefig(buf,format="png",dpi=150,bbox_inches="tight",facecolor=BG)
    plt.close(fig)
    buf.seek(0)
    return buf.read()