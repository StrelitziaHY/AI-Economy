# AI-Economy：先进人工智能条件下的政治经济学动力学模拟器

**[English README / 英文说明](README.md)**

这是一个研究任务、产能、有效需求、阶级分配与物质约束的存量—流量一致情景模拟器。

## 直接运行

- **[启动中文模拟器](https://strelitziahy.github.io/AI-Economy/index.html)**
- **[Launch the English simulator](https://strelitziahy.github.io/AI-Economy/index-en.html)**

两个文件也都可以离线使用。下载 [`index.html`](index.html) 或 [`index-en.html`](index-en.html) 后，直接用现代浏览器打开即可。每个文件都内嵌全部 JavaScript、CSS、模型和图表代码，不需要服务器、安装依赖、网络请求或外部 CDN。

> **解释边界：**这是一个透明、确定性的情景实验室，不是经过拟合的预测模型。它不预测强人工智能出现的年份，不输出社会崩溃概率，也不把参数抽样区间解释为统计置信区间。

## 功能概览

- 区分前沿 AI 能力、企业采用、技术可行自动化与实际任务自动化。
- 将自动化与新任务创造、商业化收益检验和创造性破坏结合。
- 实际产出由有效需求与五类满负荷物质产能的最小项共同决定。
- 区分控制性所有者、稀缺专家和一般家庭。
- 区分带薪就业与当前生产严格需要的劳动，以表示在岗闲置和调整滞后。
- 跟踪工资、工时、失业、劳动份额、阶级收入、所有权、租金、利润、政府债务、资本、能源与材料吞吐。
- 提供六种预设、中性基准叠加、季度播放、SVG 图表、固定种子敏感性分析、CSV/JSON/SVG 导出和逐期核算审计。
- 中英文单文件均由同一组源码构建，保证数值行为一致。

## 模型公式

以下公式描述的是**实际实现的简约形式模型**，而非仅列出理论灵感。权威实现见 [`src/model.js`](src/model.js)，默认值与取值范围见 [`src/parameters.js`](src/parameters.js)。

### 1. 时间、归一化与符号

模型采用季度步长，\(\Delta t=0.25\) 年。基期年产出与总人口均归一化为 1：\(Y_0=1\)、\(P_0=1\)。专家和一般家庭的指标为 \(j\in\{S,O\}\)。\(\operatorname{clip}(x;a,b)\) 表示把 \(x\) 投影到区间 \([a,b]\)，\(\sigma(x)=(1+e^{-x})^{-1}\)。

### 2. AI 能力、采用与自动化

前沿能力指数指数增长，企业采用服从 Logistic 递推，实际自动化逐渐向技术可行目标调整：

```math
A_{t+\Delta t}=A_t e^{g_A\Delta t},
\qquad
z_{t+\Delta t}=\left[1+\left(\frac1{z_t}-1\right)e^{-\lambda_z\Delta t}\right]^{-1},
```

```math
a_t^*=\bar a\,z_t\frac{A_t^{1.4}}{A_t^{1.4}+2^{1.4}},
\qquad
a_{t+\Delta t}=\operatorname{clip}\!\left(a_t+\lambda_a(a_t^*-a_t)\Delta t;0,\bar a\right).
```

一般劳动与专家劳动的任务系数为

```math
f_O=\max(0.03,\,1-a+\nu_O n),
```

```math
f_S=\max(0.03,\,1-\rho_S a+\chi_S a+\nu_S n),
\qquad h_j=h_j^{base}f_j,
```

其中 \(n\) 表示新产业活动，\(\rho_S\) 是专家任务相对于一般任务的可自动化比例，\(\chi_S\) 表示监督、责任与合法性节点需求，\(\nu_j\) 衡量新任务创造。

### 3. 创新与商业化

潜在创新形成率为

```math
\widetilde J_t=\varepsilon_R A_t^{0.35}
\left(\frac{s_{RD}}{0.025}\right)^{0.6}
\left(\frac{L_{S,t}}{L_{S,0}}\right)^{0.2}
\left(\frac{E_t}{E_0}\right)^{0.1}
\max\!\left(0,1-\frac{n_t}{0.8}\right).
```

新活动还必须通过商业收益检验。设新需求替代旧需求的比例为 \(\chi_s\)，进入成本为 \(F\)，上一期产出为 \(Y_{t-1}\)，则

```math
m_t=\sigma\!\left(80\left[(1-\chi_s)0.08Y_{t-1}-F\right]\right),
\qquad J_t=\widetilde J_t m_t,
```

```math
n_{t+\Delta t}=\operatorname{clip}\!\left[n_t+(J_t-\delta_n n_t)\Delta t;0,0.8\right].
```

\(J_t\) 是已经商业化的创新，只有 \((1-\chi_s)J_t\) 作为净需求脉冲进入需求机制。因此，技术可行性不自动等于商业可行性，也不自动等于净新增需求。

### 4. 五类物质产能与需求约束产出

满负荷产能为

```math
Q_t=\min\left\{
A_{K,t}K_t,\;
\frac{B_{S,t}L_{S,t}\ell_{S,t}}{h_{S,t}},\;
\frac{B_{O,t}L_{O,t}\ell_{O,t}}{h_{O,t}},\;
\frac{E_t}{e_t},\;
\frac{R_t}{r_t}
\right\}.
```

能源与材料强度分别按以下形式变化：

```math
e_t=e^{-\eta_Et}\frac{1+\iota_En_t}{1+\iota_En_0},
\qquad
r_t=e^{-\eta_Rt}\frac{1+\iota_Rn_t}{1+\iota_Rn_0},
```

且 \(E_t=E_0e^{g_Et}\)、\(R_t=R_0e^{g_Rt}\)。意愿需求与实际产出为

```math
D_t=C_t^d+I_t^d+G_t^d,
\qquad
Y_t=\max(0,\min(D_t,Q_t)).
```

若 \(D_t>0\)，配给系数为 \(\rho_t=Y_t/D_t\)，并且

```math
(C_t,I_t,G_t)=\rho_t(C_t^d,I_t^d,G_t^d).
```

所以 \(Y=C+I+G\) 按构造成立；未满足需求另行记录为 \(\max(0,D-Y)\)。

各阶级消费由收入驱动。所有者与专家满足 \(C_{j,t}^d=c_jY^d_{j,t-1}\)；一般家庭的意愿消费还包含净创新脉冲相对于初始基准差额的一半。作用于资本存量的投资率为

```math
i_t^K=\operatorname{clip}\!\left[
\delta+g^T+0.025(u_{t-1}-u_0)
+0.12(r^{net,after\ tax}_{t-1}-r_0)
+0.50(J^{net}_t-J^{net}_0);0,0.25
\right],
```

其中 \(J^{net}=(1-\chi_s)J\)、\(I_t^d=K_t i_t^K\)，政府意愿支出为 \(G_t^d=(g_0+0.02\,reform)Y_{t-1}\)。

### 5. 所需劳动、带薪就业与失业

当前生产严格需要的劳动为

```math
N_{j,t}^{req}=\operatorname{clip}\!\left(\frac{h_{j,t}Y_t}{B_{j,t}\ell_{j,t}};0,L_{j,t}\right).
```

带薪就业向 \(N_{j,t}^{req}/\bar u_N\) 调整，但不能低于当前生产所需劳动：

```math
N_{j,t+\Delta t}=\operatorname{clip}\!\left\{
\max\!\left[N_{j,t}^{req},\,
N_{j,t}+\lambda_N\left(\frac{N_{j,t}^{req}}{\bar u_N}-N_{j,t}\right)\Delta t\right];0,L_{j,t}
\right\}.
```

这一设计区分了生产所需劳动与带薪就业。失业率和产能利用率为

```math
U_t=1-\frac{N_{S,t}+N_{O,t}}{L_{S,t}+L_{O,t}},
\qquad u_t=\frac{Y_t}{Q_t}.
```

### 6. 工资冲突与工时

目标劳动份额和目标小时工资增速为

```math
\omega^*=\operatorname{clip}\!\left(\omega_0e^{0.15(\mathcal L-0.30)};0.35,0.75\right),
```

```math
g_t^{w*}=\chi_w\widehat g_{prod,t}
+\operatorname{clip}\!\left(\phi(e_{t-1}-e_0);-0.06,0.06\right)
+0.015(\mathcal L-0.30)
-0.25\ln\!\left(\frac{\omega_{t-1}}{\omega^*}\right).
```

其中 \(\mathcal L\) 是劳工议价强度，\(e\) 是就业率。工资增速状态与小时工资按以下方式更新：

```math
g_{t+\Delta t}^{w}=\operatorname{clip}\!\left[g_t^w+0.5(g_t^{w*}-g_t^w)\Delta t;-0.10,0.15\right],
\qquad
w_{t+\Delta t}=w_te^{g_{t+\Delta t}^{w}\Delta t}.
```

工时把生产率增长与产出增长之间的一部分差额转化为闲暇：

```math
g_t^\ell=\operatorname{clip}\!\left[-\tau_\ell\mathcal L\max(0,g_{prod,t-1}-g_{Y,t-1});-0.04,0.04\right],
```

```math
\ell_{t+\Delta t}=\operatorname{clip}\!\left(\ell_te^{g_t^\ell\Delta t};0.30,1.30\right).
```

### 7. 分配、租金与财政核算

专家和一般劳动总工资分别为 \(W_j=w_j\ell_jN_j\)。财产收入及其分解为

```math
\Pi=Y-W_S-W_O,
\qquad
\Pi=\Pi_P+R_{IP}+R_E+R_R.
```

租金权重为

```math
q_{IP}=0.24(1-policy),
\quad
q_E=0.05\left[1+2\max(0,D/Q_E-1)\right],
\quad
q_R=0.08\left[1+2\max(0,D/Q_R-1)\right].
```

当权重之和超过 \(0.65\) 时，各项按比例缩放；\(\Pi_P\) 是扣除稀缺租金后的生产性利润。家庭阶级 \(j\) 的总收入为

```math
Y_j^g=W_j+\theta_j(\Pi+iB),
\qquad W_K=0,
```

其中 \(\theta_j\) 是该阶级的财产持有份额。可支配收入扣除所得税和租金税，并加入转移支付：

```math
Y_j^d=Y_j^g-Tax_j^{income}-Tax_j^{rent}+T_j.
```

财政赤字和私人储蓄恒等式为

```math
Deficit=G+T+iB-Tax,
\qquad
S_{private}=\sum_jY_j^d-C=I+Deficit.
```

报告的基尼系数由三个阶级的人口份额和阶级人均可支配收入的组间洛伦兹曲线梯形积分得到。它是**组间不平等的下界**，不是完整个人收入基尼系数。

### 8. 资本、债务与所有权动态

商业化创新还会导致旧资本额外报废：

```math
K_{t+\Delta t}=\max\!\left(0.05,\,
K_t+\left[I_t-\delta K_t-\delta_{cd}J_tK_t\right]\Delta t\right),
```

```math
B_{t+\Delta t}=B_t+Deficit_t\Delta t,
\qquad
\theta_{K,t+\Delta t}=\operatorname{clip}(\theta_{K,t}-s_{own}\Delta t;0.05,1-\theta_S).
```

一般家庭的财产份额为 \(\theta_O=1-\theta_K-\theta_S\)，所以社会所有权机制转移财产索取权，而不是销毁这些索取权。

### 9. 固定种子敏感性分析

不确定性视图使用种子 `20261223` 进行 80 次确定性抽样。伪随机标准正态冲击 \(\epsilon\) 扰动以下参数：

```math
g_A'=\operatorname{clip}(g_Ae^{0.35\epsilon};0,0.30),
\qquad
\lambda_z'=\operatorname{clip}(\lambda_ze^{0.25\epsilon};0.02,0.80),
```

```math
\chi_s'=\operatorname{clip}(\chi_s+0.08\epsilon;0,1),
\quad
g_E'=\operatorname{clip}(g_E+0.005\epsilon;-0.05,0.10),
\quad
g_R'=\operatorname{clip}(g_R+0.005\epsilon;-0.05,0.08).
```

扇形图给出样本中位数和第 10/90 百分位数。它们是**情景敏感性区间**，不是估计得到的预测分布或频率学置信区间。

## 情景与输出

| 情景 | 主要实验 |
| --- | --- |
| 中性延续 | 渐进扩散与制度延续 |
| AI 加速 | 能力、采用和任务重组加快，分配改革较弱 |
| 共享繁荣 | 快速 AI 与更强的工时、税收、转移支付、租金和所有权改革 |
| 资源紧缩 | 能源与材料供给负增长，强度下降减慢 |
| 人类节点 | 认证收紧、监督需求与专家稀缺增强 |
| 创新投资 | 研发和商业化增强，进入成本与需求替代下降 |

全部参数均有中性默认值。输出包括 \(Y,Q,D,u,U,\omega\)、阶级可支配收入、组间基尼、带薪与生产所需劳动、工时、资本、债务、利润、租金、能源/资源吞吐、瓶颈类型和核算残差。

## 开发与验证

需要较新的 Node.js 运行时，无第三方运行时依赖。

```bash
# 运行模型、图表、单文件和中英文一致性测试
node --test tests/*.test.js

# 重新构建中文单文件
node build-standalone.mjs

# 重新构建英文单文件
node build-english.mjs

# 可选：在 http://127.0.0.1:5173 启动开发预览
node server.mjs
```

英文构建器发现中文字符或全角标点残留时会主动失败。测试覆盖静态恒等式、存量—流量闭合、工时、社会所有权、物理瓶颈、组间基尼、可复现敏感性分析、六种预设、参数验证、SVG 路径、单文件语法和中文版保留。

## 仓库结构

```text
index.html              自包含中文模拟器
index-en.html           自包含英文模拟器
src/model.js            共用动力系统与敏感性分析
src/parameters.js       参数、默认值、范围与预设
src/charts.js           原生 SVG 图表与导出
src/app.js              界面、播放、视图与数据导出
src/page.html           中文 HTML 源模板
styles.css              共用界面样式
build-standalone.mjs    中文单文件构建器
build-english.mjs       英文翻译与单文件构建器
tests/                  Node 测试套件
analysis.txt            原始中文调研笔记
```

## 适用范围与局限

模型不包含私人银行信用、资产价格重估、国际贸易、气候损害、内生价格通胀和完整的金融资产组合部门。初始比率是发达经济体的风格化锚点，不是带版本数据集的计量校准。AI 扩散、自动化上限、商业化、新任务和制度改革仍是明确的情景假设。使用时应一次改变少量机制，检查核算审计，并比较多个情景，而不是把单一路径当作预测。

## 参考文献

以下文献为模型机制提供理论基础；它们**不意味着**上述简约形式方程或参数值由原作者估计得到。

1. Acemoglu, D., & Restrepo, P. (2018). “The Race between Man and Machine: Implications of Technology for Growth, Factor Shares, and Employment.” *American Economic Review*, **108**(6), 1488–1542. [https://doi.org/10.1257/aer.20160696](https://doi.org/10.1257/aer.20160696)。——任务替代、新任务恢复、要素份额与就业。
2. Acemoglu, D., & Restrepo, P. (2019). “Automation and New Tasks: How Technology Displaces and Reinstates Labor.” *Journal of Economic Perspectives*, **33**(2), 3–30. [https://doi.org/10.1257/jep.33.2.3](https://doi.org/10.1257/jep.33.2.3)。——任务框架中的替代效应与新任务反向机制。
3. Bhaduri, A., & Marglin, S. (1990). “Unemployment and the Real Wage: The Economic Basis for Contesting Political Ideologies.” *Cambridge Journal of Economics*, **14**(4), 375–393. [https://doi.org/10.1093/oxfordjournals.cje.a035141](https://doi.org/10.1093/oxfordjournals.cje.a035141)。——工资主导/利润主导的需求与分配体制。
4. Goodwin, R. M. (1967). “A Growth Cycle.” 载 C. H. Feinstein 编，*Socialism, Capitalism and Economic Growth: Essays Presented to Maurice Dobb*, 54–58. Cambridge University Press。——就业—工资分配冲突；本实现另加入目标劳动份额修正与调整边界。
5. Aghion, P., & Howitt, P. (1992). “A Model of Growth Through Creative Destruction.” *Econometrica*, **60**(2), 323–351. [https://doi.org/10.2307/2951599](https://doi.org/10.2307/2951599)。——创新与既有资本淘汰。
6. Kalecki, M. (1971). *Selected Essays on the Dynamics of the Capitalist Economy 1933–1970*. Cambridge University Press。——有效需求、投资与利润实现。
7. Godley, W., & Lavoie, M. (2007). *Monetary Economics: An Integrated Approach to Credit, Money, Income, Production and Wealth*. Palgrave Macmillan。——存量—流量一致性；本仓库实现的是较小的实际经济子系统，而非其完整货币模型。

第 1—3 和第 5 项的 DOI 书目信息已通过 Crossref 与出版方记录核对；其余专著和论文集章节未添加未经确认的 DOI 链接。
