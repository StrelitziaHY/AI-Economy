# AI-Economy

**[中文说明 / 中文版 README](README.zh-CN.md)**

A stock–flow consistent scenario simulator for tasks, capacity, effective demand, class distribution, and physical constraints under advanced artificial intelligence.

## Run the simulator

- **[Launch the English simulator](https://strelitziahy.github.io/AI-Economy/index-en.html)**
- **[启动中文模拟器](https://strelitziahy.github.io/AI-Economy/index.html)**

The same two files also work offline. Download [`index-en.html`](index-en.html) or [`index.html`](index.html), then open it directly in a modern browser. Each file embeds all JavaScript, CSS, model code, and charts; no server, package installation, network request, or external CDN is required.

> **Interpretive status:** this is a transparent, deterministic scenario laboratory, not a fitted forecasting model. It does not predict when advanced AI will arrive, assign probabilities to social collapse, or interpret sampled parameter intervals as statistical confidence intervals.

## What it does

- Separates frontier AI capability, firm adoption, technically feasible automation, and realized task automation.
- Combines automation with new-task creation, a commercialization-return test, and creative destruction.
- Computes actual output as the minimum of effective demand and five full-utilization physical capacities.
- Distinguishes controlling owners, scarce experts, and general households.
- Separates paid employment from labor strictly required for current production, allowing on-the-job slack and adjustment lags.
- Tracks wages, working time, unemployment, labor share, class income, ownership, rents, profit, government debt, capital, energy, and material throughput.
- Provides six presets, a neutral baseline overlay, quarterly playback, SVG charts, fixed-seed sensitivity analysis, CSV/JSON/SVG export, and period-by-period accounting audits.
- Keeps Chinese and English numerical behavior identical by building both standalone editions from the same source modules.

## Calculation flow at a glance

[![AI-Economy calculation flow and feedback](AI-Economy-flowchart-en.png)](AI-Economy-flowchart-en.png)

The diagram uses symbols rather than formulas: colored solid arrows trace same-period determination and constraints, the thick blue chain links demand, capacity, and output, and orange dashed arrows indicate lagged feedback or state returns.

[Open the full-resolution PNG](AI-Economy-flowchart-en.png) · [Download the editable SVG](AI-Economy-flowchart-en.svg)

## Model equations

The equations below describe the **implemented reduced-form model**, not merely its qualitative inspiration. The authoritative implementation is [`src/model.js`](src/model.js), with defaults and bounds in [`src/parameters.js`](src/parameters.js). Mathematical symbols are concise documentation notation for the descriptive variable names used in the source. Numerical coefficients are transparent scenario choices unless explicitly described as initial calibration anchors.

### 1. Time, classes, units, and notation

The step length is quarterly, $\Delta t=0.25$ years. Initial annual output and total population are normalized to one: $Y_0=1$ and $P_0=1$. The class index is $c\in\lbrace K,S,O\rbrace$: controlling owners, scarce experts, and general households. Only the latter two supply production labor, indexed by $j\in\lbrace S,O\rbrace$; owners have no wage income in the model.

Output $Y$, consumption $C$, investment $I$, government expenditure $G$, and commercial innovation $J$ are annualized flows, whereas capital $K$ and government debt $B$ are stocks. Thus a quarterly stock update multiplies a flow by $\Delta t$. The notation $t-\Delta t$ always means the previous quarter. $\mathrm{clip}(x;a,b)$ projects $x$ onto $[a,b]$, while $\sigma(x)=(1+e^{-x})^{-1}$ is a smooth weight between zero and one.

### 2. Initial state and calibration

The initial capacity-utilization rate is $u_0$, so full-utilization physical capacity is $Q_0=Y_0/u_0$. The capital–output ratio $k_K$ and initial debt–output ratio $b_0$ determine $K_0$ and $B_0$. Frontier AI capability starts at $A_0=1$, new-industry activity at $n_0=0.03$, firm adoption at $z_0$, and initial task exposure at $\xi_0$. With long-run automation ceiling $\bar a$, actual initial automation is calibrated as

$$
Q_0=\frac1{u_0},\qquad K_0=k_K,\qquad B_0=b_0,\qquad
a_0=\mathrm{clip}(0.25\xi_0z_0;0,\bar a).
$$

The last relation converts initial exposure and adoption into a smaller realized automation share. It does not interpret exposure as an unemployment probability.

The fixed owner population share is $P_K$. Initial expert and general labor supplies, $L_{S,0}$ and $L_{O,0}$, equal their respective population shares; therefore

$$
L_{S,0}+L_{O,0}=1-P_K.
$$

Initial unemployment $U_0$, labor income share $\omega_0$, and the expert wage premium determine initial employment and wage bills. Initial consumption, investment $I_0$, and government expenditure $G_0$ sum to $Y_0$. The baseline accumulation trend $g^T$ consistently guides initial investment and the target initial fiscal deficit; it does **not** lock subsequent output growth to an exogenous path.

Machine, expert-labor, general-labor, energy, and material capacities are initialized at $1.03Q_0$, $1.01Q_0$, $1.01Q_0$, $1.02Q_0$, and $Q_0$, respectively. Baseline task coefficients are then calibrated to those capacities. Initial tax and general-household consumption propensities are also calibrated to the initial expenditure and fiscal structure, rather than estimated from a time series.

### 3. AI capability, adoption, automation, and augmentation

Frontier capability $A_t$ grows at continuous annual rate $g_A$. Firm adoption $z_t$ follows a logistic recursion with speed $\lambda_z$. Actual task automation $a_t$ adjusts at speed $\lambda_a$ toward the technically feasible target $a_t^{\ast}$, which cannot exceed $\bar a$:

$$
A_{t+\Delta t}=A_t e^{g_A\Delta t},
\qquad
z_{t+\Delta t}=\left[1+\left(\frac1{z_t}-1\right)e^{-\lambda_z\Delta t}\right]^{-1},
$$

$$
a_{t+\Delta t}^{\ast}=\bar a\,z_{t+\Delta t}\frac{A_{t+\Delta t}^{1.4}}{A_{t+\Delta t}^{1.4}+2^{1.4}},
\qquad
a_{t+\Delta t}=\mathrm{clip}\!\left(a_t+\lambda_a(a_{t+\Delta t}^{\ast}-a_t)\Delta t;0,\bar a\right).
$$

These relations separate three ideas: a frontier technology can improve before firms adopt it, and firms can adopt it before reorganizing tasks around it. Each target is evaluated from that step's newly updated capability and adoption; actual automation starts from its previous value and adjusts with a lag.

For production labor $j$, $f_j$ is a task-requirement multiplier. The coefficient $h_j^{base}$ is the baseline labor requirement when $f_j=1$, calibrated to initial labor capacity; their product $h_j=h_j^{base}f_j$ is the resulting requirement per unit of output before labor augmentation and working time are applied. Here $\rho_S$ is expert-task automation relative to general tasks, $\chi_S$ represents oversight and responsibility requirements, and $\nu_j$ measures new-task creation per unit of new-industry activity $n_t$:

$$
f_{O,t}=\max(0.03,\,1-a_t+\nu_On_t),
$$

$$
f_{S,t}=\max(0.03,\,1-\rho_Sa_t+\chi_Sa_t+\nu_Sn_t),
\qquad h_{j,t}=h_j^{base}f_{j,t}.
$$

Automation lowers existing task requirements, whereas oversight and new industries create human tasks. The floor $0.03$ prevents labor requirements from disappearing altogether in this reduced-form representation.

AI also raises the effective output obtained from each unit of capital or labor. Capital productivity $A_{K,t}$ and labor augmentation $\Lambda_{j,t}$ use the adoption-weighted AI growth rate $g_Az_t$:

$$
\begin{aligned}
A_{K,t}&=A_{K,t-\Delta t}e^{(0.005+0.15g_Az_t)\Delta t},\\
\Lambda_{S,t}&=\Lambda_{S,t-\Delta t}e^{(0.010+0.20g_Az_t)\Delta t},\\
\Lambda_{O,t}&=\Lambda_{O,t-\Delta t}e^{(0.010+0.25g_Az_t)\Delta t}.
\end{aligned}
$$

The constant terms allow modest non-AI technical progress. Augmentation makes each unit of an input more productive; automation instead changes how much human task input is required. They are related but distinct channels.

### 4. Innovation and commercialization

Potential innovation $\widetilde J_t$ responds to research efficiency $\varepsilon_R$, the R&D expenditure share $s_{RD}$, expert labor $L_{S,t}$, energy supply $E_t$, and the remaining stock of opportunities, represented by distance of $n_t$ from its upper bound $0.8$:

$$
\widetilde J_t=\varepsilon_R A_t^{0.35}
\left(\frac{s_{RD}}{0.025}\right)^{0.6}
\left(\frac{L_{S,t}}{L_{S,0}}\right)^{0.2}
\left(\frac{E_t}{E_0}\right)^{0.1}
\max\!\left(0,1-\frac{n_t}{0.8}\right).
$$

The exponents are scenario elasticities: more AI, R&D, experts, or energy raises potential innovation, while the final factor makes further ideas harder to find as new-industry activity approaches its bound. R&D is already contained in investment or government expenditure, so it is not added to demand a second time.

Commercialization is a **soft return test**, not a binary threshold. Let $s_{sub}$ be the share of new activity that substitutes for old demand, $F$ the entry cost, and $m_t$ the commercialization weight. Using previous-quarter output $Y_{t-\Delta t}$,

$$
m_t=\sigma\!\left(80\left[(1-s_{sub})0.08Y_{t-\Delta t}-F\right]\right),
\qquad J_t=\widetilde J_t m_t.
$$

The term $(1-s_{sub})0.08Y_{t-\Delta t}$ is the scenario's expected net-return measure. When it exceeds entry cost, $m_t$ approaches one; when it is lower, $m_t$ approaches zero; at equality, $m_t=0.5$. The coefficient $80$ controls smoothness and $0.08$ converts demand into the return measure; neither is an econometric estimate. Commercially realized innovation is $J_t$.

New-industry activity accumulates through $J_t$, decays at rate $\delta_n$, and is bounded above by $0.8$:

$$
n_{t+\Delta t}=\mathrm{clip}\!\left[n_t+(J_t-\delta_nn_t)\Delta t;0,0.8\right].
$$

Only $J_t^{net}=(1-s_{sub})J_t$ enters demand as a net innovation impulse. Thus technical feasibility need not become commercial production, and gross innovation need not create an equal amount of net new demand.

### 5. Physical capacity, effective demand, and rationing

Full-utilization physical capacity $Q_t$ is limited by machine capital $K_t$, expert and general labor supplies $L_{j,t}$, annual working-time indices $\ell_{j,t}$, labor requirements $h_{j,t}$, energy supply $E_t$, and material flow $M_t$. Energy and material intensities are $\kappa_{E,t}$ and $\kappa_{M,t}$:

$$
Q_t=\min\left\lbrace
A_{K,t}K_t,\;
\frac{\Lambda_{S,t}L_{S,t}\ell_{S,t}}{h_{S,t}},\;
\frac{\Lambda_{O,t}L_{O,t}\ell_{O,t}}{h_{O,t}},\;
\frac{E_t}{\kappa_{E,t}},\;
\frac{M_t}{\kappa_{M,t}}
\right\rbrace.
$$

The minimum means that the scarcest indispensable input constrains the whole production process. For example, abundant machines cannot compensate for insufficient energy or missing expert labor.

Energy and material supplies grow at continuous annual rates $g_E$ and $g_M$. Their intensities decline at baseline rates $\eta_E$ and $\eta_M$, while $\iota_E$ and $\iota_M$ measure how new industries change input requirements:

$$
E_t=E_0e^{g_Et},\qquad M_t=M_0e^{g_Mt},
$$

$$
\kappa_{E,t}=e^{-\eta_Et}\frac{1+\iota_En_t}{1+\iota_En_0},
\qquad
\kappa_{M,t}=e^{-\eta_Mt}\frac{1+\iota_Mn_t}{1+\iota_Mn_0}.
$$

Lower intensity means less energy or material per unit of output. Positive innovation coefficients can offset or reverse that saving by making new industries more input-intensive.

Desired consumption, investment, and government expenditure carry superscript $d$; their sum is effective demand $D_t$. Actual output is the smaller of demand and physical capacity:

$$
D_t=\max(0,C_t^d+I_t^d+G_t^d),
\qquad
Y_t=\max(0,\min(D_t,Q_t)).
$$

Demand shortfalls leave capacity idle, while a physical bottleneck prevents all desired spending from becoming real output. The outer bound keeps aggregate demand nonnegative even if an extreme income path makes some desired consumption negative. If $D_t>0$, the common rationing factor is $\rho_t=Y_t/D_t$:

$$
(C_t,I_t,G_t)=\rho_t(C_t^d,I_t^d,G_t^d).
$$

Proportional rationing preserves $Y_t=C_t+I_t+G_t$ by construction. Unmet demand, $\max(0,D_t-Y_t)$, is reported separately rather than treated as realized output.

For owners and experts, desired consumption is a fraction $c_c$ of previous-quarter disposable income $Y_{c,t-\Delta t}^{disp}$. For general households, $c_O$ is calibrated from the initial expenditure structure and clipped to $[0.05,0.995]$; their demand also receives half of the net innovation impulse relative to its initial value:

$$
C_{c,t}^d=c_cY_{c,t-\Delta t}^{disp}\quad(c=K,S),
$$

$$
C_{O,t}^d=\max\!\left\lbrace0,\,
c_OY_{O,t-\Delta t}^{disp}
+\frac12(J_t^{net}-J_0^{net})Y_{t-\Delta t}\right\rbrace.
$$

These are behavioral consumption rules: current spending responds with one quarter's lag to income, and general households cannot desire negative consumption.

The investment rate $i_t^K$ responds to capacity utilization $u_t=Y_t/Q_t$, the previous after-tax net return on productive capital $r_t^{net,\tau}$ and its initial value $r_0^{net,\tau}$, and the net innovation impulse. Here $\delta$ is the depreciation rate, $g^T$ is the baseline accumulation trend, $\mathcal R$ is distribution-reform intensity, and $g_0=G_0/Y_0$ is the baseline government-expenditure share:

$$
i_t^K=\mathrm{clip}\!\left[
\delta+g^T+0.025(u_{t-\Delta t}-u_0)
+0.12(r_{t-\Delta t}^{net,\tau}-r_0^{net,\tau})
+0.50(J_t^{net}-J_0^{net});0,0.25
\right],
$$

$$
I_t^d=\max(0,K_ti_t^K),
\qquad
G_t^d=\max\!\left(0,(g_0+0.02\mathcal R)Y_{t-\Delta t}\right).
$$

Higher utilization, returns, and net innovation encourage investment; depreciation and trend growth set its baseline. Government expenditure grows with lagged output and rises modestly under distribution reform. The return symbol denotes productive profit after rents, depreciation, and owner income tax, divided by capital; its exact accounting appears below.

### 6. Required labor, paid employment, and unemployment

Strictly required employment $N_{j,t}^{req}$ is the labor needed for current output after task requirements, augmentation, and working time are taken into account:

$$
N_{j,t}^{req}=\mathrm{clip}\!\left(\frac{h_{j,t}Y_t}{\Lambda_{j,t}\ell_{j,t}};0,L_{j,t}\right).
$$

Paid employment $N_{j,t}$ need not equal this minimum because firms can retain slack labor. The baseline required-to-paid labor ratio $\bar u_N$ is **not** the unemployment rate. It defines an employment target $\widetilde N_{j,t}$, while $\lambda_N$ controls quarterly adjustment:

$$
\widetilde N_{j,t}=\mathrm{clip}\!\left(\frac{N_{j,t}^{req}}{\bar u_N};0,L_{j,t}\right),
$$

$$
N_{j,t}=\mathrm{clip}\!\left\lbrace
\max\!\left[N_{j,t}^{req},\,
N_{j,t-\Delta t}+\lambda_N(\widetilde N_{j,t}-N_{j,t-\Delta t})\Delta t\right];0,L_{j,t}
\right\rbrace.
$$

Current production needs are met immediately, but movement toward the broader paid-employment target is gradual. Employment cannot fall below required labor or exceed labor supply. Initially, $N_{j,0}=L_{j,0}(1-U_0)$.

Class unemployment rates are $U_{j,t}=\mathrm{clip}(1-N_{j,t}/L_{j,t};0,0.98)$. Aggregate unemployment $U_t$ is their labor-supply-weighted average, while $u_t$ remains capacity utilization:

$$
U_t=\mathrm{clip}\!\left(\frac{U_{S,t}L_{S,t}+U_{O,t}L_{O,t}}{L_{S,t}+L_{O,t}};0,0.98\right),
\qquad u_t=\frac{Y_t}{Q_t}.
$$

The $0.98$ bound prevents the unemployment state from reaching $100\%$ in extreme scenarios. The model therefore distinguishes technological labor saving from realized unemployment: labor can be saved through lower employment, shorter working time, higher output, or a combination of these outcomes.

### 7. Wage conflict, working time, and expert supply

The hourly wage is $w_{j,t}$, annual working time per employed person is $\ell_{j,t}$, and the total wage bill is $W_{j,t}=w_{j,t}\ell_{j,t}N_{j,t}$. For positive paid hours and output, labor productivity $p_t$ divides output by total paid hours:

$$
p_t=\frac{Y_t}{N_{S,t}\ell_{S,t}+N_{O,t}\ell_{O,t}},
\qquad
\omega_t=\frac{W_{S,t}+W_{O,t}}{Y_t},
$$

where $\omega_t$ is the actual labor income share.

For positive previous-quarter values, smoothed annual productivity growth $\widehat g_{p,t}$ and output growth $\widehat g_{Y,t}$ update from the latest quarterly growth rates:

$$
\begin{aligned}
\widehat g_{p,t}&=\widehat g_{p,t-\Delta t}+0.35\left[\frac{p_t/p_{t-\Delta t}-1}{\Delta t}-\widehat g_{p,t-\Delta t}\right],\\
\widehat g_{Y,t}&=\widehat g_{Y,t-\Delta t}+0.35\left[\frac{Y_t/Y_{t-\Delta t}-1}{\Delta t}-\widehat g_{Y,t-\Delta t}\right].
\end{aligned}
$$

Both start at $g^T$. Smoothing prevents a single quarterly observation from fully determining wage and working-time behavior.

The target labor share $\omega^{\ast}$ rises with labor bargaining strength $\mathcal L$ relative to its neutral value $0.30$:

$$
\omega^{\ast}=\mathrm{clip}\!\left(\omega_0e^{0.15(\mathcal L-0.30)};0.35,0.75\right).
$$

For each labor group $j$, let $x_{j,t}=1-U_{j,t}$ be its employment rate and $x_{j,0}=1-U_0$ its initial value. Target hourly-wage growth combines productivity pass-through $\chi_w$, employment sensitivity $\phi$, bargaining strength, and correction toward $\omega^{\ast}$:

$$
g_{j,t}^{w\ast}=\chi_w\widehat g_{p,t}
+\mathrm{clip}\!\left(\phi(x_{j,t}-x_{j,0});-0.06,0.06\right)
+0.015(\mathcal L-0.30)
-0.25\ln\!\left(\frac{\mathrm{clip}(\omega_t;0.05,1.5)}{\omega^{\ast}}\right).
$$

Tighter employment and stronger bargaining raise target wage growth. If the actual labor share is above its target, the final logarithmic term dampens further growth; if it is below target, the term supports catch-up.

Wage-growth states adjust gradually and are bounded. Hourly wages then grow exponentially:

$$
g_{j,t+\Delta t}^{w}=\mathrm{clip}\!\left[g_{j,t}^{w}+0.5(g_{j,t}^{w\ast}-g_{j,t}^{w})\Delta t;-0.10,0.15\right],
$$

$$
w_{j,t+\Delta t}=w_{j,t}e^{g_{j,t+\Delta t}^{w}\Delta t}.
$$

This gradual adjustment represents contracts and conflict rather than instantaneous market clearing at a single economy-wide wage.

Working time converts part of the gap between productivity and output growth into leisure. The response coefficient is $\tau_\ell$:

$$
g_{j,t+\Delta t}^{\ell}=\mathrm{clip}\!\left[-\tau_\ell\mathcal L\max(0,\widehat g_{p,t}-\widehat g_{Y,t});-0.04,0.04\right],
$$

$$
\ell_{j,t+\Delta t}=\mathrm{clip}\!\left(\ell_{j,t}e^{g_{j,t+\Delta t}^{\ell}\Delta t};0.30,1.30\right).
$$

When productivity grows faster than output, stronger labor bargaining can reduce working time instead of allowing all labor saving to appear as job losses.

Expert supply also adjusts slowly. Let $s_{S,t}=L_{S,t}/(L_{S,t}+L_{O,t})$ be the expert share of non-owner population, $\lambda_S$ the training speed, and $c_{cred}$ the credential-restriction parameter. Its target responds to public expenditure relative to baseline, the current expert wage premium relative to its initial value, and credential scarcity:

$$
s_{S,t}^{\ast}=\mathrm{clip}\!\left[
s_{S,0}+0.20\left(\frac{G_{t-\Delta t}}{Y_{t-\Delta t}}-g_0\right)
+0.01\ln\!\left(\frac{w_{S,t}/w_{O,t}}{w_{S,0}/w_{O,0}}\right)-c_{cred};0.02,0.60
\right],
$$

$$
s_{S,t}=s_{S,t-\Delta t}+\lambda_S(s_{S,t}^{\ast}-s_{S,t-\Delta t})\Delta t,
\qquad
L_{S,t}=(1-P_K)s_{S,t},\quad L_{O,t}=1-P_K-L_{S,t}.
$$

More public services and a higher expert wage premium encourage expert formation; tighter credential restrictions reduce the target. The lag represents education and training rather than instantaneous occupational conversion.

### 8. Property income, rents, taxes, and transfers

Total property income $\Pi_t$ is output remaining after both wage bills. It consists of productive profit $\Pi_{P,t}$ and intellectual-property, energy, and material rents $R_{IP,t},R_{E,t},R_{M,t}$:

$$
\Pi_t=Y_t-W_{S,t}-W_{O,t},
\qquad
\Pi_t=\Pi_{P,t}+R_{IP,t}+R_{E,t}+R_{M,t}.
$$

This is an income-allocation identity, not an assumption that all property income is profit in the ordinary productive sense.

Rent weights depend on competition policy $\mathcal P$ and demand pressure on energy capacity $Q_{E,t}=E_t/\kappa_{E,t}$ and material capacity $Q_{M,t}=M_t/\kappa_{M,t}$:

$$
q_{IP,t}=0.24(1-\mathcal P),\quad
q_{E,t}=0.05\left[1+2\max(0,D_t/Q_{E,t}-1)\right],
$$

$$
q_{M,t}=0.08\left[1+2\max(0,D_t/Q_{M,t}-1)\right].
$$

Stronger competition policy reduces intellectual-property rent, while excess demand increases energy or material scarcity rent. For rent category $k\in\lbrace IP,E,M\rbrace$, if $\Pi_t>0$, each rent is $R_{k,t}=\Pi_tq_{k,t}\min[1,0.65/(q_{IP,t}+q_{E,t}+q_{M,t})]$, so total rent cannot exceed $65\%$ of property income. If $\Pi_t\leq0$, all three rents are zero and $\Pi_{P,t}=\Pi_t$.

Each class owns a share $\theta_{c,t}$ of property and government interest claims. With effective real interest rate $i$, gross class income is

$$
Y_{c,t}^g=W_{c,t}+\theta_{c,t}(\Pi_t+iB_t),
\qquad W_{K,t}=0.
$$

Thus owners receive no wages, while experts and general households can receive both labor and property income according to their ownership shares.

Income-tax rates $\tau_{c,t}$ contain a calibrated common scale $\zeta$, reform adjustments $\mathcal R$, and a debt-feedback surcharge controlled by $\phi_B$. The scale is calibrated so the initial deficit is close to $g^TB_0$ and is clipped to $[0.05,3]$:

$$
\begin{aligned}
\tau_{K,t}&=\mathrm{clip}\!\left[\zeta(0.45+0.10\mathcal R)+0.05\phi_B\max(0,B_t/Y_t-b_0);0,0.95\right],\\
\tau_{S,t}&=\mathrm{clip}\!\left[\zeta(0.25+0.02\mathcal R)+0.05\phi_B\max(0,B_t/Y_t-b_0);0,0.95\right],\\
\tau_{O,t}&=\mathrm{clip}\!\left[\zeta(0.21-0.03\mathcal R)+0.05\phi_B\max(0,B_t/Y_t-b_0);0,0.95\right].
\end{aligned}
$$

Distribution reform raises the baseline owner and expert tax-rate terms while lowering the general-household term. A debt ratio above its initial value adds a common surcharge when the fiscal feedback is active.

The effective rent tax rate $\tau_{R,t}$ starts from base rate $\tau_R^{base}$. Total transfers $\mathcal T_t$ include the baseline transfer-to-output ratio $\bar T$, reform, and an automatic response to unemployment above $U_0$; class-specific transfers are $T_{c,t}$:

$$
\tau_{R,t}=\mathrm{clip}(\tau_R^{base}+0.15\mathcal R;0,0.90),
$$

$$
\mathcal T_t=Y_t\max\!\left[0,\bar T+0.04\mathcal R+0.20\max(0,U_t-U_0)\right],
\qquad
(T_{K,t},T_{S,t},T_{O,t})=(0,0.25\mathcal T_t,0.75\mathcal T_t).
$$

Reform increases rent taxation and transfers; unemployment activates additional transfers. Experts receive $25\%$ and general households $75\%$, while controlling owners receive none in this simplified rule.

Taxes apply to positive gross income and to owned rents. Disposable income $Y_{c,t}^{disp}$ is gross income minus both taxes plus transfers:

$$
Tax_{c,t}^{income}=\tau_{c,t}\max(0,Y_{c,t}^g),\qquad
Tax_{c,t}^{rent}=\tau_{R,t}\theta_{c,t}(R_{IP,t}+R_{E,t}+R_{M,t}),
$$

$$
Y_{c,t}^{disp}=Y_{c,t}^g-Tax_{c,t}^{income}-Tax_{c,t}^{rent}+T_{c,t}.
$$

The after-tax net return used by investment is $r_t^{net,\tau}=[(\Pi_{P,t}-\delta K_t)/K_t](1-\tau_{K,t})$ for positive $K_t$. Depreciation is deducted before calculating the return, and owner income tax is then applied.

With $Tax_t$ denoting total income and rent taxes, the fiscal deficit and private saving are

$$
Deficit_t=G_t+\mathcal T_t+iB_t-Tax_t,
\qquad
S_{private,t}=\sum_cY_{c,t}^{disp}-C_t=I_t+Deficit_t.
$$

The first relation is the government budget account. The second follows from the model's income and expenditure accounts; it is not an additional household behavior equation.

The reported Gini coefficient uses the three population shares and class mean disposable incomes in a trapezoidal integration of the grouped Lorenz curve. When class disposable incomes are nonnegative, it is a **between-group lower bound** on individual inequality because within-class differences are ignored. If a simulated class income is negative, it should be read only as the implementation's grouped index, not as a strict individual-Gini bound.

### 9. Capital, debt, and ownership dynamics

Investment adds to capital, ordinary depreciation removes $\delta K_t$, and commercially realized innovation causes additional creative destruction with coefficient $\delta_{cd}$:

$$
K_{t+\Delta t}=\max\!\left(0.05,\,
K_t+\left[I_t-\delta K_t-\delta_{cd}J_tK_t\right]\Delta t\right).
$$

The lower bound is a numerical safeguard. Government debt accumulates the deficit, while the social-ownership speed $s_{own}$ gradually transfers property claims away from controlling owners. The expert ownership share $\theta_S$ is fixed:

$$
B_{t+\Delta t}=B_t+Deficit_t\Delta t,
\qquad
\theta_{K,t+\Delta t}=\mathrm{clip}(\theta_{K,t}-s_{own}\Delta t;0.05,1-\theta_S).
$$

The general-household ownership share is $\theta_{O,t}=1-\theta_{K,t}-\theta_S$. Social ownership therefore redistributes claims rather than destroying wealth or adding new output by itself.

### 10. Fixed-seed sensitivity analysis

The sensitivity view runs 80 deterministic simulations with seed `20261223`. At the start of each sample path, independent pseudorandom standard-normal draws $\epsilon$ perturb five parameters. Each sampled parameter set then remains fixed for the entire path; these are not new random shocks every quarter:

$$
g_A'=\mathrm{clip}(g_Ae^{0.35\epsilon};0,0.30),
\qquad
\lambda_z'=\mathrm{clip}(\lambda_ze^{0.25\epsilon};0.02,0.80),
$$

$$
s_{sub}'=\mathrm{clip}(s_{sub}+0.08\epsilon;0,1),
\quad
g_E'=\mathrm{clip}(g_E+0.005\epsilon;-0.05,0.10),
\quad
g_M'=\mathrm{clip}(g_M+0.005\epsilon;-0.05,0.08).
$$

AI growth and adoption speed receive multiplicative perturbations; substitution and physical-supply growth receive additive perturbations. The fan charts report the across-path median and 10th/90th percentiles for output, unemployment, labor share, and capacity utilization. The fixed seed makes the exercise reproducible, but these are **scenario-sensitivity bands**, not estimated predictive distributions or frequentist confidence intervals.

## Presets and outputs

| Preset | Main experiment |
| --- | --- |
| Neutral continuation | Gradual diffusion and institutional continuity |
| Accelerated AI | Faster capability, adoption, and task reorganization with weak reform |
| Shared prosperity | Rapid AI plus stronger working-time, tax, transfer, rent, and ownership reform |
| Resource scarcity | Negative energy/material supply growth and slower intensity decline |
| Human nodes | Stronger credential restrictions, oversight demand, and expert scarcity |
| Innovation investment | Higher R&D and commercialization, lower entry cost and demand substitution |

All parameters have neutral scenario defaults, not econometric estimates. The table lists only each preset's main experiment; exact overrides, defaults, and bounds are given in [`src/parameters.js`](src/parameters.js). Outputs include $Y,Q,D,u,U,\omega$, class disposable income, between-group Gini, paid and required labor, working time, capital, debt, profit, rents, energy/resource throughput, bottleneck identity, and accounting residuals.

## Development and verification

Requires a current Node.js runtime; there are no third-party runtime dependencies.

```bash
# Run all model, chart, standalone-file, and bilingual parity tests
node --test tests/*.test.js

# Rebuild the Chinese standalone file
node build-standalone.mjs

# Rebuild the English standalone file
node build-english.mjs

# Optional development preview at http://127.0.0.1:5173
node server.mjs
```

The English builder fails if Chinese characters or full-width punctuation remain in its output. Tests cover static identities, stock–flow closure, working time, social ownership, physical bottlenecks, grouped Gini, reproducible sensitivity analysis, all six presets, parameter validation, SVG paths, standalone syntax, and preservation of the Chinese edition.

## Repository layout

```text
index.html              Self-contained Chinese simulator
index-en.html           Self-contained English simulator
src/model.js            Shared dynamical system and sensitivity analysis
src/parameters.js       Parameters, defaults, bounds, and presets
src/charts.js           Native SVG charts and export
src/app.js              UI, playback, views, and data export
src/page.html           Chinese HTML source template
styles.css              Shared interface styles
build-standalone.mjs    Chinese single-file builder
build-english.mjs       English translation and single-file builder
tests/                  Node test suite
analysis.txt            Original Chinese research notes
```

## Scope and limitations

The model excludes private bank credit, asset-price revaluation, international trade, climate damages, endogenous price inflation, and a fully specified financial portfolio sector. Initial ratios are stylized advanced-economy anchors rather than a versioned econometric calibration. AI diffusion, automation ceilings, commercialization, new tasks, and institutional reforms remain explicit scenario assumptions. Change one mechanism at a time, or use a clearly defined set of joint parameters; inspect accounting audits and compare several presets rather than treating a single path as a forecast.

## References

These works motivate mechanisms in the model; they do **not** imply that the reduced-form equations or parameter values above were estimated by those authors.

1. Acemoglu, D., & Restrepo, P. (2018). “The Race between Man and Machine: Implications of Technology for Growth, Factor Shares, and Employment.” *American Economic Review*, **108**(6), 1488–1542. [https://doi.org/10.1257/aer.20160696](https://doi.org/10.1257/aer.20160696). — Task displacement, reinstatement, factor shares, and employment.
2. Acemoglu, D., & Restrepo, P. (2019). “Automation and New Tasks: How Technology Displaces and Reinstates Labor.” *Journal of Economic Perspectives*, **33**(2), 3–30. [https://doi.org/10.1257/jep.33.2.3](https://doi.org/10.1257/jep.33.2.3). — Task-based displacement and new-task countermechanisms.
3. Bhaduri, A., & Marglin, S. (1990). “Unemployment and the Real Wage: The Economic Basis for Contesting Political Ideologies.” *Cambridge Journal of Economics*, **14**(4), 375–393. [https://doi.org/10.1093/oxfordjournals.cje.a035141](https://doi.org/10.1093/oxfordjournals.cje.a035141). — Wage-led/profit-led demand and distribution regimes.
4. Goodwin, R. M. (1967). “A Growth Cycle.” In C. H. Feinstein (ed.), *Socialism, Capitalism and Economic Growth: Essays Presented to Maurice Dobb*, 54–58. Cambridge University Press. — Employment–wage distributive conflict; the implementation adds a target-labor-share correction and adjustment bounds.
5. Aghion, P., & Howitt, P. (1992). “A Model of Growth Through Creative Destruction.” *Econometrica*, **60**(2), 323–351. [https://doi.org/10.2307/2951599](https://doi.org/10.2307/2951599). — Innovation and obsolescence of existing capital.
6. Kalecki, M. (1971). *Selected Essays on the Dynamics of the Capitalist Economy 1933–1970*. Cambridge University Press. — Effective demand, investment, and profit realization.
7. Godley, W., & Lavoie, M. (2007). *Monetary Economics: An Integrated Approach to Credit, Money, Income, Production and Wealth*. Palgrave Macmillan. — Stock–flow consistency; this repository implements a smaller real-economy subsystem rather than the full monetary model.

Bibliographic DOI metadata for references 1–3 and 5 were checked against Crossref and publisher records. The remaining books/chapter are cited without speculative DOI links.
