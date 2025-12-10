// 提示词生成器
class PromptGenerator {
    constructor() {
        // 提示词模板
        this.template = `请生成一张儿童识字小报《{{scene}}》，竖版 A4，学习小报版式，适合 5–9 岁孩子 认字与看图识物。

# 一、小报标题区（顶部）

**顶部居中大标题**：《{{title}}》
* **风格**：十字小报 / 儿童学习报感
* **文本要求**：大字、醒目、卡通手写体、彩色描边
* **装饰**：周围添加与 {{scene}} 相关的贴纸风装饰，颜色鲜艳

# 二、小报主体（中间主画面）

画面中心是一幅 **卡通插画风的「{{scene}}」场景**：
* **整体气氛**：明亮、温暖、积极
* **构图**：物体边界清晰，方便对应文字，不要过于拥挤。

**场景分区与核心内容**
1.  **核心区域 A（主要对象）**：表现 {{scene}} 的核心活动。
2.  **核心区域 B（配套设施）**：展示相关的工具或物品。
3.  **核心区域 C（环境背景）**：体现环境特征（如墙面、指示牌等）。

**主题人物**
* **角色**：1 位可爱卡通人物（职业/身份：与 {{scene}} 匹配）。
* **动作**：正在进行与场景相关的自然互动。

# 三、必画物体与识字清单（Generated Content）

**请务必在画面中清晰绘制以下物体，并为其预留贴标签的位置：**

**1. 核心角色与设施：**
{{coreWords}}

**2. 常见物品/工具：**
{{itemWords}}

**3. 环境与装饰：**
{{envWords}}

*(注意：画面中的物体数量不限于此，但以上列表必须作为重点描绘对象)*

# 四、识字标注规则

对上述清单中的物体，贴上中文识字标签：
* **格式**：两行制（第一行拼音带声调，第二行简体汉字）。
* **样式**：彩色小贴纸风格，白底黑字或深色字，清晰可读。
* **排版**：标签靠近对应的物体，不遮挡主体。

# 五、画风参数
* **风格**：儿童绘本风 + 识字小报风
* **色彩**：高饱和、明快、温暖 (High Saturation, Warm Tone)
* **质量**：8k resolution, high detail, vector illustration style, clean lines.`;

        // 场景词汇库
        this.sceneWordLibrary = {
            '超市': {
                core: ['shōu yín yuán 收银员', 'huò jià 货架', 'gòu wù chē 购物车', 'shāng pǐn 商品', 'jià gé biāo qiān 价格标签'],
                items: ['píng guǒ 苹果', 'niú nǎi 牛奶', 'miàn bāo 面包', 'jī dàn 鸡蛋', 'shū cài 蔬菜', 'shuǐ guǒ 水果', 'yǐn liào 饮料', 'líng shí 零食'],
                environment: ['chū kǒu 出口', 'rù kǒu 入口', 'dēng 灯', 'qiáng 墙', 'dì bǎn 地板', 'gòu wù dài 购物袋']
            },
            '医院': {
                core: ['yī shēng 医生', 'hù shi 护士', 'bìng chuáng 病床', 'yào xiāng 药箱', 'tīng zhěn qì 听诊器'],
                items: ['yào pǐn 药品', 'zhēn tǒng 针筒', 'tǐ wēn jì 体温计', 'kǒu zhào 口罩', 'bìng lì 病历', 'yǐ zi 椅子'],
                environment: ['zǒu láng 走廊', 'zhěn shì 诊室', 'chuāng hù 窗户', 'mén 门', 'guà hào chù 挂号处']
            },
            '公园': {
                core: ['huā huā shíng 花花绳', 'qiū qiān 秋千', 'huá tī 滑梯', 'mù mǎ 木马', 'shā chí 沙池'],
                items: ['huā 草', 'shù 树', 'niǎo 鸟', 'hú dié 蝴蝶', 'xiǎo niǎo 小鸟', 'qiú 球'],
                environment: ['cháng yǐ 长椅', 'lù jiāo 路灯', 'lù xiǎo 路小', 'huā tán 花坛', 'fēng jǐng 风景']
            },
            '学校': {
                core: ['lǎo shī 老师', 'jiǎng táng 讲堂', 'hēi bǎn 黑板', 'zhuō yǐ 桌椅', 'tī shi 梯时'],
                items: ['shū 书', 'bǐ 笔', 'běn zi 本子', 'wén jù hé 文具盒', 'shū bāo 书包', 'yǔ wén jiào cái 语文教材'],
                environment: ['jiào shì 教室', 'zǒu láng 走廊', 'cāo chǎng 操场', 'tú shū guǎn 图书馆', 'shí táng 食堂']
            },
            '动物园': {
                core: ['xìng xìng 猩猩', 'hóu zi 猴子', 'dà xiàng 大象', 'cháng jǐng lù 长颈鹿', 'lǎo hǔ 老虎'],
                items: ['zhù lái 笼来', 'shí wù 食物', 'shuǐ chí 水池', 'wán jù 玩具', 'shuǐ guǒ 水果'],
                environment: ['zhǎn lǎn guǎn 展览馆', 'xiū xi qū 休息区', 'biāo zhì pái 标志牌', 'wéi lán 围栏', 'cǎo píng 草坪']
            },
            '家庭': {
                core: ['bà ba 爸爸', 'mā ma 妈妈', 'hái zi 孩子', 'yé ye 爷爷', 'nǎi nai 奶奶'],
                items: ['shā fā 沙发', 'diàn shì 电视', 'zhuō zi 桌子', 'yǐ zi 椅子', 'chuáng 床'],
                environment: ['kè tīng 客厅', 'wò shì 卧室', 'chú fáng 厨房', 'wèi shēng jiān 卫生间', 'yáng tái 阳台']
            }
        };

        // 通用词汇库（用于处理未知场景）
        this.commonWords = {
            core: ['rén wù 人物', 'wù tǐ 物体', 'shè shī 设施'],
            items: ['wù pǐn 物品', 'gōng jù 工具', 'wán jù 玩具'],
            environment: ['huán jìng 环境', 'zhuāng shì 装饰', 'bèi jǐng 背景']
        };
    }

    // 生成提示词
    generate(scene, title) {
        // 获取场景词汇
        const words = this.getSceneWords(scene);

        // 替换模板中的占位符
        return this.template
            .replace(/{{scene}}/g, scene)
            .replace(/{{title}}/g, title)
            .replace(/{{coreWords}}/g, words.core.join('\n'))
            .replace(/{{itemWords}}/g, words.items.join('\n'))
            .replace(/{{envWords}}/g, words.environment.join('\n'));
    }

    // 获取场景词汇
    getSceneWords(scene) {
        // 首先查找预设场景
        if (this.sceneWordLibrary[scene]) {
            return this.sceneWordLibrary[scene];
        }

        // 尝试匹配相似场景
        for (const [key, value] of Object.entries(this.sceneWordLibrary)) {
            if (scene.includes(key) || key.includes(scene)) {
                return value;
            }
        }

        // 如果都没有匹配，生成基础词汇
        return this.generateDefaultWords(scene);
    }

    // 为未知场景生成基础词汇
    generateDefaultWords(scene) {
        // 根据场景名称推测可能的词汇
        const coreWords = [];
        const itemWords = [];
        const envWords = [];

        // 添加场景名称本身
        coreWords.push(`${this.getPinyin(scene)} ${scene}`);

        // 根据常见模式生成词汇
        if (scene.includes('店') || scene.includes('商场')) {
            coreWords.push('diàn yuán 店员', 'huò jià 货架');
            itemWords.push('shāng pǐn 商品', 'bāo guǒ 包裹');
            envWords.push('mén mén 门', 'chuāng hu 窗户');
        } else if (scene.includes('园') || scene.includes('场')) {
            coreWords.push('guǎn lǐ yuán 管理员', 'shè shī 设施');
            itemWords.push('wù pǐn 物品', 'gōng jù 工具');
            envWords.push('lù 路', 'shù 树');
        } else {
            // 使用通用词汇
            coreWords.push(...this.commonWords.core);
            itemWords.push(...this.commonWords.items);
            envWords.push(...this.commonWords.environment);
        }

        return {
            core: coreWords,
            items: itemWords,
            environment: envWords
        };
    }

    // 简单的拼音转换（仅用于生成基础拼音）
    getPinyin(text) {
        // 这里只是一个简单的示例，实际应用中可能需要更完整的拼音库
        const pinyinMap = {
            '超': 'chāo',
            '市': 'shì',
            '医': 'yī',
            '院': 'yuàn',
            '公': 'gōng',
            '园': 'yuán',
            '学': 'xué',
            '校': 'xiào',
            '动': 'dòng',
            '物': 'wù',
            '家': 'jiā',
            '庭': 'tíng'
        };

        let pinyin = '';
        for (const char of text) {
            pinyin += pinyinMap[char] || char;
            pinyin += ' ';
        }
        return pinyin.trim();
    }

    // 添加新场景词汇
    addSceneWords(scene, words) {
        this.sceneWordLibrary[scene] = {
            core: words.core || [],
            items: words.items || [],
            environment: words.environment || []
        };
    }

    // 获取所有场景列表
    getAllScenes() {
        return Object.keys(this.sceneWordLibrary);
    }

    // 验证生成的提示词
    validatePrompt(prompt) {
        if (!prompt) return false;

        // 检查是否包含必要的部分
        const requiredParts = [
            '儿童识字小报',
            '核心角色与设施',
            '常见物品/工具',
            '环境与装饰',
            '识字标注规则'
        ];

        return requiredParts.every(part => prompt.includes(part));
    }

    // 更新提示词模板
    updateTemplate(newTemplate) {
        this.template = newTemplate;
    }

    // 获取当前模板
    getTemplate() {
        return this.template;
    }
}

// 创建全局实例
window.promptGenerator = new PromptGenerator();