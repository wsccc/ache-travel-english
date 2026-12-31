export const lessons = [
  {
    id: "airport",
    day: 1,
    location: "机场 · 行李提取处",
    title: "拿错的行李箱",
    setup: "刚到洛杉矶，一位女旅客拉走了一个和你那只很像的银色行李箱。你的箱子挂着红色行李牌，背面画着一颗蓝星。",
    ending: "她看了看两个箱子上的姓名，笑着跟你换了回来。你拉着挂红牌的箱子走出大厅。",
    turns: [
      {
        en: "Does yours have a red tag on it?",
        zh: "你的箱子上也挂着红色行李牌吗？",
        goal: "说有，请她把牌子翻过来",
        example: "Yes, it does. Could you turn the tag over?",
        alt: "Yeah. Can you flip the tag over?",
        phrase: "turn the tag over",
        gloss: "把牌子翻过来",
        tip: "这里的 yours 就是 your bag，指你的箱子。",
        keys: ["yes", "yeah", "turn", "flip", "over"]
      },
      {
        en: "Sure. What should I look for?",
        zh: "好呀。要找什么标记？",
        goal: "告诉她背面有颗蓝星",
        example: "There's a blue star on the back.",
        alt: "You should see a blue star on the back.",
        phrase: "on the back",
        gloss: "在背面",
        tip: "如果星星在正面，就说 on the front。",
        keys: ["blue", "star", "on the back"]
      },
      {
        en: "Oh, a blue star! So this one's yours?",
        zh: "啊，有颗蓝星！那这个箱子是你的吧？",
        goal: "确认，再问旁边那个是不是她的",
        example: "Yes, thanks! Is that one next to it yours?",
        alt: "It is! Could the one next to it be yours?",
        phrase: "Is that one yours?",
        gloss: "那个是你的吗？",
        tip: "两个箱子都在眼前，指着说 that one 就够了。",
        keys: ["that one", "the one", "next to", "yours"]
      },
      {
        en: "I think so! Could you grab it for me?",
        zh: "应该是！你能帮我拿一下吗？",
        goal: "答应她，把箱子递过去",
        example: "Sure. Here you go.",
        alt: "Of course. Here you are.",
        phrase: "Here you go.",
        gloss: "给你。",
        tip: "把东西递给对方时，顺口说一句 Here you go 就很自然。",
        keys: ["sure", "of course", "here you go", "here you are"]
      }
    ]
  },
  {
    id: "cafe",
    day: 1,
    location: "机场 · 咖啡柜台",
    title: "小杯用完了",
    setup: "去酒店前，你想买一杯小杯冰拿铁带走。记得要张纸质小票。",
    ending: "你把小票收进口袋，端着中杯冰拿铁去等车。杯子比预想的大了一圈。",
    turns: [
      {
        en: "What can I get started for you?",
        zh: "想喝点什么？",
        goal: "点一杯小杯冰拿铁",
        example: "Could I get a small iced latte, please?",
        alt: "A small iced latte, please.",
        phrase: "a small iced latte",
        gloss: "一杯小杯冰拿铁",
        tip: "点单时先说杯型，再说冷热，最后说饮品名。",
        keys: ["small", "iced", "latte"]
      },
      {
        en: "We're out of small cups. Is a medium okay?",
        zh: "小杯用完了，换成中杯行吗？",
        goal: "同意换中杯，问问多少钱",
        example: "Sure. How much is a medium?",
        alt: "That's fine. How much is it?",
        phrase: "We're out of small cups.",
        gloss: "我们的小杯用完了。",
        tip: "听到 out of，留意后面说的哪样东西没了。",
        keys: ["sure", "fine", "how much", "medium"]
      },
      {
        en: "It's five dollars. For here or to go?",
        zh: "五美元。在这儿喝还是带走？",
        goal: "告诉店员你要带走",
        example: "To go, please.",
        alt: "I'll take it to go, thanks.",
        phrase: "For here or to go?",
        gloss: "在这儿用还是带走？",
        tip: "听到二选一，直接重复你要的那半句就行。",
        keys: ["to go", "take it"]
      },
      {
        en: "Would you like a receipt?",
        zh: "需要小票吗？",
        goal: "请店员给你纸质小票",
        example: "Yes, a paper receipt, please.",
        alt: "Could you print one for me, please?",
        phrase: "a paper receipt",
        gloss: "一张纸质小票",
        tip: "receipt 里的 p 不发音，重音在第二个音节。",
        keys: ["paper", "receipt", "print"]
      }
    ]
  },
  {
    id: "hotel",
    day: 1,
    location: "精品酒店 · 前台",
    title: "泳池边的派对",
    setup: "日落时，你到了洛杉矶的一家精品酒店。你订了两晚，想住得安静些。",
    ending: "你拿到三楼的房卡。推开窗，小院里的橙树还映着晚霞。",
    turns: [
      {
        en: "Hi there! Are you checking in?",
        zh: "您好！来办入住吗？",
        goal: "说来办入住，订了两晚",
        example: "Yes, I have a reservation for two nights.",
        alt: "Yes, I booked a room for two nights.",
        phrase: "for two nights",
        gloss: "住两晚",
        tip: "说酒店住多久，通常按晚数算，用 nights。",
        keys: ["reservation", "booked", "two nights"]
      },
      {
        en: "There's a pool party tonight. Want a quieter room?",
        zh: "今晚泳池边有派对。想换间安静点的房间吗？",
        goal: "说好，希望离泳池远点",
        example: "Yes, please. Somewhere away from the pool.",
        alt: "That'd be great. As far from the pool as possible, please.",
        phrase: "away from the pool",
        gloss: "离泳池远些",
        tip: "想离电梯远些，可以说 away from the elevator。",
        keys: ["away", "far", "pool", "yes", "great"]
      },
      {
        en: "Would a third-floor room facing the courtyard work?",
        zh: "三楼有间朝内院的房间，您看行吗？",
        goal: "没听清，请对方再说一遍",
        example: "Sorry, could you say that again?",
        alt: "I didn't catch that. Could you repeat it, please?",
        phrase: "I didn't catch that.",
        gloss: "我刚才没听清。",
        tip: "没听清时先说 Sorry，再请对方重复，语气很自然。",
        keys: ["again", "repeat", "catch", "sorry"]
      },
      {
        en: "Third floor, facing the courtyard. Does that work?",
        zh: "三楼，朝内院。您看可以吗？",
        goal: "接受这间房并道谢",
        example: "Yes, that sounds great. Thank you.",
        alt: "That works for me, thanks.",
        phrase: "That works for me.",
        gloss: "我觉得这样可以。",
        tip: "商量房间或时间时，work 常用来问安排是否合适。",
        keys: ["yes", "great", "works", "thank you", "thanks"]
      }
    ]
  }
];
