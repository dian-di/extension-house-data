import { $$, createShadowContainer, getEle, scrollAndBlink, injectBorderStyles } from '@/lib'
import { h } from '@/core/jsx-runtime'
// 导入 content.css 确保它被 Tailwind 编译，但会在 manifest hooks 中移除自动注入
import './content.css'

interface DynamicObject {
  [key: string]: string | number | null
}

export function getAttrs(el: Element) {
  const res = {} as DynamicObject
  for (const key in el.attributes) {
    if (Number.isNaN(+key)) {
      res[key] = el.attributes[key].value
    }
  }
  return res
}

function getNumber(str: string | null | undefined): number {
  return Number((str || '').replace(/[^(\d|.)]/g, ''))
}

enum AreaType {
  Manual = 0, // 测量,
  Automatic = 1, // 套内,
}

type AreaInfo = {
  size: number
  type: AreaType
}

function getAutoAreaEle() {
  return getEle('.louceng+li')
}

function getAreaInfo(): AreaInfo {
  // 页面已有测量/套内面积
  const areaEle = getAutoAreaEle()
  let areaNum = 0
  // biome-ignore lint/complexity/noForEach: <explanation>
  areaEle?.childNodes.forEach((item) => {
    if (item.nodeType === 3 && item.textContent?.trim()) {
      areaNum = getNumber(item.textContent.trim())
    }
  })
  if (areaNum) {
    return {
      size: areaNum,
      type: AreaType.Automatic,
    }
  }
  const infoEle = document.getElementById('infoList')
  if (!infoEle) {
    return {
      size: 0,
      type: AreaType.Manual,
    }
  }
  const areaSize = Array.from($$('.col:nth-child(2)', infoEle))
    .map((item) => getNumber(item.textContent))
    .reduce((acc, cur) => acc + Number(cur), 0)
  return {
    size: getNum(areaSize),
    type: AreaType.Manual,
  }
}

function getNum(number: number) {
  return Number(number.toFixed(2))
}

export default defineContentScript({
  matches: ['<all_urls>'],
  async main() {
      // 注入border.css到页面（影响原网页样式）
      await injectBorderStyles()
      
      const areaInfo: AreaInfo = getAreaInfo()
      if (!areaInfo.size) return
      const priceEle = getEle('.price-container .price')
      const priceTextEle = getEle('.price-container .price .text')
      const unitEle = getEle('.price-container .price .unit')
      const areaEle = getEle('.houseInfo .area')
      if (!areaEle) return
      const totalArea = getEle('.mainInfo', areaEle)
      const totalAreaNumber = getNumber(totalArea?.textContent)
      if (!priceEle || !areaEle) return
    
      // 为priceEle添加类
      priceEle.classList.add('flex', 'w-full')
      priceTextEle?.classList.add('flex-1')
      unitEle?.classList.add('mt-3', 'ml-1')
      const totalPriceEle = getEle('.total', priceEle)
      const housePrice = Number(totalPriceEle?.textContent)
      const unitPrice = Math.ceil((housePrice * 10000) / areaInfo.size)
      const taxElTarget = getEle('.jing-item + .item')
      let hasTaxInfo = false
      const tax = taxElTarget?.querySelector('.number')?.textContent
      if (tax) hasTaxInfo = true
      const taxNumber = getNumber(tax)
      const agencyFee = [housePrice * 0.01, housePrice * 0.03]
      const totalPriceLow = (housePrice + taxNumber + agencyFee[0]).toFixed(2)
      const totalPriceHigh = (housePrice + taxNumber + agencyFee[1]).toFixed(2)
    
      // 装修情况
      const labelList = $$('#introduction .label')
      const decorateEle = labelList.find((item) => item.textContent?.trim() === '装修情况')
      // TODO: 装修有精装、简装、毛坯
      const needRedecorate = decorateEle && decorateEle.nextSibling?.textContent?.trim() !== '精装'
      let redecoratePriceLow = '0'
      let redecoratePriceMid = '0'
      let redecoratePriceHigh = '0'
      if (needRedecorate) {
        redecoratePriceLow = (areaInfo.size * 0.1).toFixed(2)
        redecoratePriceMid = (areaInfo.size * 0.2).toFixed(2)
        redecoratePriceHigh = (areaInfo.size * 0.3).toFixed(2)
      }
      // 跳转至测量/套内面积数据
      const goToAreaEle = () => {
        let target: HTMLElement | null = null
        if (areaInfo.type === AreaType.Manual) {
          target = document.getElementById('infoList')
        } else {
          target = getAutoAreaEle() as HTMLElement
        }
        if (!target) return
        scrollAndBlink(target)
      }
    
      const goToTaxEle = () => {
        if (!taxElTarget) return
        scrollAndBlink(taxElTarget)
      }
    
      const goToDecorateEle = () => {
        const target = decorateEle?.parentElement as HTMLElement
        if (!target) return
        scrollAndBlink(target)
      }
    
      const areaTarget = () => (
        <a className="cursor-pointer text-primary" onClick={goToAreaEle}>
          {areaInfo.type === AreaType.Manual ? '测量面积' : '套内面积'}
        </a>
      )
    
      const taxTarget = () => (
        <span className="underline text-green" onClick={goToTaxEle}>
          {tax}
        </span>
      )
    
      const decorateTarget = () => (
        <a className="cursor-pointer text-primary" onClick={goToDecorateEle}>
          {needRedecorate ? '简装/毛坯' : '精装'}
        </a>
      )
    
      const priceInfoEle = (
        <div className="my-1">
          <div className="text-xs text-info">
            {hasTaxInfo ? (
              <span>
                <span className="cursor-pointer text-lg font-semibold text-warning hover:underline">
                  {taxTarget()}
                  <span className="text-xs font-normal">万</span>
                </span>
                税费
              </span>
            ) : (
              ''
            )}
            <span>
              <span className="text-lg font-semibold text-warning">
                {agencyFee[0].toFixed(2)}~{agencyFee[1].toFixed(2)}
                <span className="text-xs font-normal">万</span>
              </span>
              中介费
            </span>
          </div>
          <div className="my-1 text-xs text-info">
            <span className="text-lg font-semibold text-warning">
              {totalPriceLow}~{totalPriceHigh}
              <span className="text-xs font-normal">万</span>
            </span>
            购房总成本{hasTaxInfo ? '' : '(不含税费)'}
          </div>
          <div className="mt-2 text-sm text-info border border-primary p-1 rounded-sm bg-secondary">
            <div className="mb-2">装修成本(当前房屋为{decorateTarget()})</div>
            <div>
              {needRedecorate ? (
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-warning">
                    <div className="text-sm font-normal">{redecoratePriceLow}万</div>
                    <div className="text-xs font-normal text-info">(1000/㎡)</div>
                  </div>
                  <div className="font-semibold text-warning">
                    <div className="text-sm font-normal">{redecoratePriceMid}万</div>
                    <div className="text-xs font-normal text-info">(2000/㎡)</div>
                  </div>
                  <div className="font-semibold text-warning">
                    <div className="text-sm font-normal">{redecoratePriceHigh}万</div>
                    <div className="text-xs font-normal text-info">(3000/㎡)</div>
                  </div>
                </div>
              ) : (
                <div className="font-semibold text-warning">
                  0<span className="text-xs font-normal">万</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ) as unknown as HTMLElement
    
      // 测量/套内面积对应价格
      const finalPriceEle = (
        <div className="final-price-ele my-1 flex items-center">
          <div className="text-xs">
            <span className="text-lg font-semibold text-warning">{unitPrice}</span>元/平米
            <span className="text-info">(根据{areaTarget()}计算)</span>
          </div>
        </div>
      ) as unknown as HTMLElement
    
      // 测量/套内面积
      const finalAreaEle = (
        <div className="final-area-ele my-1 flex w-[150px] items-center">
          <div className="text-xs">
            <span className="text-lg font-semibold text-warning">{areaInfo.size}</span>平米
            <span className="text-info">({areaTarget()})</span>
          </div>
        </div>
      ) as unknown as HTMLElement
    
      // 得房率
      const efficiencyRatio = `${((areaInfo.size / totalAreaNumber) * 100).toFixed(2)}%`
    
      const efficiencyRatioEle = (
        <div className="flex items-center">
          <div className="text-xs">
            <span className="text-lg font-semibold text-warning">{efficiencyRatio}</span>
            <span>得房率</span>
            <span className="text-info">(根据{areaTarget()}计算)</span>
          </div>
        </div>
      ) as unknown as HTMLElement
    
      const subInfoEle = getEle('.subInfo', areaEle) as HTMLElement
      
      // 使用Shadow DOM隔离插入元素
      const finalPriceShadowHost = await createShadowContainer(finalPriceEle)
      const finalAreaShadowHost = await createShadowContainer(finalAreaEle)
      const efficiencyRatioShadowHost = await createShadowContainer(efficiencyRatioEle)
      const priceInfoShadowHost = await createShadowContainer(priceInfoEle)
      
      getEle('.text', priceEle)?.insertBefore(
        finalPriceShadowHost,
        getEle('.text .tax', priceEle) as HTMLElement,
      )
      areaEle.insertBefore(finalAreaShadowHost, subInfoEle)
      areaEle.insertBefore(efficiencyRatioShadowHost, subInfoEle)
      const priceContainer = getEle('.price-container .price div.text')
      priceContainer?.appendChild(priceInfoShadowHost)
  },
})
